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
  🛒 Amazon account access: connection method, marketplace and, for the catalog
  feed, its address and read-only key. Used by the onboarding flow and by
  Settings › Provider connection; the rules are in `amazon.ts`.
-->
<template>
  <div class="b-amazon-access">
    <!-- A saved connection keeps the method it was created with. -->
    <u-smart-select
      v-if="canChooseMethod"
      v-model="draft.oauth"
      class="sd-modern-smart-select"
      :items="methods"
      item-value="value"
      :item-text="(item) => item.title"
      :item-description="(item) => item.description"
      item-icon="icon"
      :disabled="disabled"
      :aria-label="$t('shop_connect.amazon.source')"
      force-show-all
      accessible
      border
      @update:model-value="$emit('edit')"
    />

    <connect-setup-field
      v-model="draft.country"
      class="b-amazon-access__market"
      :items="markets"
      :label="$t('shop_connect.amazon.marketplace')"
      :hint="$t('shop_connect.onboarding.amazon.market_hint')"
      :placeholder="$t('shop_connect.onboarding.amazon.market_placeholder')"
      :readonly="disabled"
      :locked="!!shopConnect"
      icon="globe"
      @update:model-value="$emit('edit')"
    />

    <v-expand-transition>
      <div v-if="feed && (!shopConnect || replacing)">
        <div class="b-amazon-access__fields">
          <connect-setup-field
            v-model.trim="draft.feedUrl"
            :label="$t('shop_connect.amazon.feed_url')"
            :hint="
              $t(
                shopConnect
                  ? 'shop_connect.amazon.feed_replace'
                  : 'shop_connect.amazon.feed_url_hint',
              )
            "
            :error="
              draft.feedUrl && !urlValid
                ? $t('shop_connect.amazon.feed_url_error')
                : null
            "
            :readonly="disabled"
            type="url"
            code
            @update:model-value="$emit('edit')"
          />
          <connect-setup-field
            v-model="draft.feedKey"
            :label="$t('shop_connect.amazon.feed_key')"
            :hint="$t('shop_connect.amazon.feed_key_hint')"
            :error="
              draft.feedKey && !keyValid
                ? $t('shop_connect.amazon.feed_key_error')
                : null
            "
            :readonly="disabled"
            secret
            code
            @update:model-value="$emit('edit')"
          />
        </div>
        <amazon-feed-guide class="b-amazon-access__guide" />
      </div>
    </v-expand-transition>

    <connect-setup-redirect
      v-if="!feed && !shopConnect"
      class="b-amazon-access__redirect"
      :shop="shop"
      :connect="connect"
      :place="$t('shop_connect.onboarding.amazon.place')"
    />
  </div>
</template>

<script lang="ts">
import USmartSelect from "../../../../ui/smart/select/USmartSelect.vue";
import ConnectSetupField from "../../shop/add/setup/ConnectSetupField.vue";
import ConnectSetupRedirect from "../../shop/add/setup/ConnectSetupRedirect.vue";
import AmazonFeedGuide from "./AmazonFeedGuide.vue";
import {
  AMAZON_MARKETS,
  amazonSite,
  usesFeed,
  validFeedKey,
  validFeedUrl,
} from "./amazon.ts";

export default {
  name: "AmazonAccess",
  components: {
    USmartSelect,
    ConnectSetupField,
    ConnectSetupRedirect,
    AmazonFeedGuide,
  },
  emits: ["edit"],
  props: {
    shop: { type: Object, required: true },
    connect: { type: Object, required: true },
    /** The saved connection, in Settings. */
    shopConnect: { type: Object, default: null },
    /** `AmazonDraft`: the only place this screen writes to. */
    draft: { type: Object, required: true },
    params: { type: Object, default: () => ({}) },
    disabled: { type: Boolean, default: false },
    /** Settings: the merchant asked to replace the saved feed address and key. */
    replacing: { type: Boolean, default: false },
  },
  computed: {
    feed() {
      return usesFeed(this.draft, this);
    },
    /** Seller Central authorization is offered only where it is set up. */
    canChooseMethod() {
      return !this.shopConnect && this.connect.amazon_oauth_available === true;
    },
    methods() {
      const t = (key: string) => this.$t(`shop_connect.${key}`);
      return [
        {
          value: false,
          icon: "rss_feed",
          title: t("amazon.feed"),
          description: t("onboarding.amazon.feed_body"),
        },
        {
          value: true,
          icon: "verified_user",
          title: t("amazon.oauth"),
          description: t("onboarding.amazon.oauth_body"),
        },
      ];
    },
    markets() {
      return AMAZON_MARKETS.map((code) => ({
        title: `${this.getCountryName(code)} · ${amazonSite(code)}`,
        value: code,
      }));
    },
    keyValid() {
      return validFeedKey(this.draft.feedKey);
    },
    urlValid() {
      return validFeedUrl(
        this.draft.feedUrl,
        this.draft.feedKey,
        this.shopConnect
          ? (this.shopConnect.settings?.feed_host ?? "")
          : undefined,
      );
    },
  },
};
</script>

<style lang="scss" scoped>
.b-amazon-access {
  &__market {
    max-width: 520px;
    margin-block-start: 16px;
  }
  &__fields {
    display: grid;
    gap: 14px;
    max-width: 520px;
    margin-block-start: 14px;
  }
  &__guide {
    margin-block-start: 16px;
  }
  &__redirect {
    margin-block-start: 18px;
  }
}
</style>
