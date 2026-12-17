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
  🛍 WooCommerce account access: the store address, then approve in WooCommerce
  or paste REST API keys. The rules are in `woocommerce.ts`.
-->
<template>
  <div class="b-woo-access">
    <div class="b-woo-access__fields">
      <connect-setup-field
        v-model.trim="draft.endpoint"
        :label="$t('shop_connect.onboarding.woocommerce.address')"
        :hint="$t('shop_connect.onboarding.woocommerce.address_hint')"
        :error="
          draft.endpoint && !addressValid
            ? $t('shop_connect.onboarding.woocommerce.address_error')
            : null
        "
        :readonly="disabled"
        placeholder="https://"
        type="url"
        icon="globe"
        code
        @update:model-value="$emit('edit')"
      />
    </div>

    <h3 id="woo-method">
      {{ $t("shop_connect.onboarding.woocommerce.method_title") }}
    </h3>
    <u-smart-select
      v-model="draft.method"
      class="sd-modern-smart-select"
      :items="methods"
      item-value="value"
      :item-text="(item) => item.title"
      :item-description="(item) => item.description"
      item-icon="icon"
      :disabled="disabled"
      aria-labelledby="woo-method"
      force-show-all
      accessible
      border
      @update:model-value="onMethod"
    >
      <template #append-title="{ item }">
        <span v-if="item.recommended" class="sd-modern-tag ms-2">{{
          $t("shop_connect.onboarding.recommended")
        }}</span>
      </template>
    </u-smart-select>

    <template v-if="draft.method === 'keys'">
      <div class="b-woo-access__fields b-woo-access__keys">
        <connect-setup-field
          v-model.trim="draft.key"
          :label="$t('shop_connect.onboarding.woocommerce.key')"
          :hint="$t('shop_connect.onboarding.woocommerce.key_hint')"
          :error="
            draft.key && !keyValid
              ? $t('shop_connect.onboarding.woocommerce.key_error')
              : null
          "
          :readonly="disabled"
          secret
          code
          @update:model-value="$emit('edit')"
        />
        <connect-setup-field
          v-model.trim="draft.secret"
          :label="$t('shop_connect.onboarding.woocommerce.secret')"
          :hint="$t('shop_connect.onboarding.woocommerce.secret_hint')"
          :error="
            draft.secret && !secretValid
              ? $t('shop_connect.onboarding.woocommerce.secret_error')
              : null
          "
          :readonly="disabled"
          secret
          code
          @update:model-value="$emit('edit')"
        />
      </div>
      <connect-setup-privacy :name="connect.name" />
    </template>
    <connect-setup-redirect
      v-else
      class="b-woo-access__redirect"
      :shop="shop"
      :connect="connect"
      :place="$t('shop_connect.onboarding.woocommerce.place')"
    />
  </div>
</template>

<script lang="ts">
import USmartSelect from "../../../../ui/smart/select/USmartSelect.vue";
import ConnectSetupField from "../../shop/add/setup/ConnectSetupField.vue";
import ConnectSetupPrivacy from "../../shop/add/setup/ConnectSetupPrivacy.vue";
import ConnectSetupRedirect from "../../shop/add/setup/ConnectSetupRedirect.vue";
import {
  clearWooCommerceDraft,
  validConsumerKey,
  validConsumerSecret,
  validStoreAddress,
} from "./woocommerce.ts";

export default {
  name: "WooCommerceAccess",
  components: {
    USmartSelect,
    ConnectSetupField,
    ConnectSetupPrivacy,
    ConnectSetupRedirect,
  },
  emits: ["edit"],
  props: {
    shop: { type: Object, required: true },
    connect: { type: Object, required: true },
    /** `WooCommerceDraft`: the only place this screen writes to. */
    draft: { type: Object, required: true },
    params: { type: Object, default: () => ({}) },
    disabled: { type: Boolean, default: false },
  },
  computed: {
    methods() {
      const t = (key: string) =>
        this.$t(`shop_connect.onboarding.woocommerce.${key}`);
      return [
        {
          value: "approve",
          icon: "verified_user",
          title: t("approve"),
          description: t("approve_body"),
          recommended: true,
        },
        {
          value: "keys",
          icon: "vpn_key",
          title: t("keys"),
          description: t("keys_body"),
        },
      ];
    },
    addressValid() {
      return validStoreAddress(this.draft.endpoint);
    },
    keyValid() {
      return validConsumerKey(this.draft.key);
    },
    secretValid() {
      return validConsumerSecret(this.draft.secret);
    },
  },
  methods: {
    onMethod() {
      // Keys typed for the other method are not kept around.
      clearWooCommerceDraft(this.draft);
      this.$emit("edit");
    },
  },
};
</script>

<style lang="scss" scoped>
.b-woo-access {
  &__fields {
    display: grid;
    gap: 14px;
    max-width: 520px;
  }
  &__keys {
    margin-block-start: 14px;
  }
  h3 {
    margin: 20px 0 10px;
    font-size: 13px;
    font-weight: 600;
    line-height: 20px;
  }
  &__redirect {
    margin-block-start: 16px;
  }
}
</style>
