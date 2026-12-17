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
  🖨 Printify account access: paste a token, then choose which Printify store
  to connect. The rules are in `printify.ts`.
-->
<template>
  <div class="b-printify-access">
    <div class="b-printify-access__token">
      <connect-setup-field
        v-model.trim="draft.token"
        :label="$t('shop_connect.onboarding.printify.token')"
        :hint="
          found ? undefined : $t('shop_connect.onboarding.printify.token_hint')
        "
        :error="
          rejected ? $t('shop_connect.onboarding.printify.token_error') : null
        "
        :readonly="disabled || looking"
        :locked="found"
        secret
        code
        @update:model-value="onType"
        @keydown.enter="lookUp"
      >
        <!-- Beside the box, not beside its label. -->
        <template #action>
          <v-btn
            v-if="found"
            class="sd-modern-button"
            variant="outlined"
            :disabled="disabled"
            @click="change"
          >
            <connect-icon name="edit" :size="16" />
            {{ $t("shop_connect.onboarding.printify.change_token") }}
          </v-btn>
          <v-btn
            v-else
            class="sd-modern-button"
            variant="outlined"
            :disabled="disabled || !tokenValid"
            :loading="looking"
            @click="lookUp"
          >
            <connect-icon name="search" :size="16" />
            {{ $t("shop_connect.onboarding.printify.find_stores") }}
          </v-btn>
        </template>
      </connect-setup-field>
    </div>

    <template v-if="found">
      <div v-if="!draft.stores.length" class="sd-modern-notice" role="status">
        <connect-icon class="sd-modern-notice__icon" name="info" :size="16" />
        <p class="sd-modern-notice__content">
          {{ $t("shop_connect.onboarding.printify.no_stores") }}
        </p>
      </div>
      <template v-else>
        <h3 id="printify-stores">
          {{ $t("shop_connect.onboarding.printify.stores_title") }}
        </h3>
        <p>
          {{
            $t(
              "shop_connect.onboarding.printify.stores_body",
              { count: $n(draft.stores.length) },
              draft.stores.length,
            )
          }}
        </p>
        <u-smart-select
          v-model="draft.storeId"
          class="sd-modern-smart-select"
          :items="draft.stores"
          item-value="id"
          item-text="title"
          :item-description="
            (store) =>
              $t('shop_connect.onboarding.printify.store_id', { id: store.id })
          "
          :item-icon="() => 'storefront'"
          :disabled="disabled"
          aria-labelledby="printify-stores"
          force-show-all
          accessible
          border
          @update:model-value="$emit('edit')"
        >
          <!-- A store's name comes from Printify, so it is printed as text. -->
          <template #title="{ item }">
            <b>{{ item.title }}</b>
          </template>
        </u-smart-select>
      </template>
    </template>

    <connect-setup-privacy :name="connect.name" />
  </div>
</template>

<script lang="ts">
import USmartSelect from "../../../../ui/smart/select/USmartSelect.vue";
import ConnectIcon from "../../shop/add/ConnectIcon.vue";
import ConnectSetupField from "../../shop/add/setup/ConnectSetupField.vue";
import ConnectSetupPrivacy from "../../shop/add/setup/ConnectSetupPrivacy.vue";
import {
  clearPrintifyDraft,
  receiveStores,
  storeLookup,
  validToken,
} from "./printify.ts";

export default {
  name: "PrintifyAccess",
  components: {
    USmartSelect,
    ConnectIcon,
    ConnectSetupField,
    ConnectSetupPrivacy,
  },
  emits: ["edit"],
  props: {
    shop: { type: Object, required: true },
    connect: { type: Object, required: true },
    /** `PrintifyDraft`: the only place this screen writes to. */
    draft: { type: Object, required: true },
    params: { type: Object, default: () => ({}) },
    disabled: { type: Boolean, default: false },
  },
  data: () => ({
    looking: false,
    /** Printify turned the token down, or could not be reached. */
    rejected: false,
  }),
  computed: {
    tokenValid() {
      return validToken(this.draft.token);
    },
    /** The token was accepted and its stores are listed. */
    found() {
      return Array.isArray(this.draft.stores);
    },
  },
  methods: {
    onType() {
      this.rejected = false;
      this.$emit("edit");
    },
    change() {
      clearPrintifyDraft(this.draft);
      this.$emit("edit");
    },
    lookUp() {
      if (this.disabled || this.looking || this.found || !this.tokenValid)
        return;
      this.looking = true;
      this.rejected = false;
      const token = this.draft.token;
      axios
        .post(
          window.API.POST_SHOP_CONNECT_SETUP_DIRECT(
            this.shop.id,
            this.connect.code,
          ),
          storeLookup(this.draft),
        )
        .then(({ data }) => {
          // The answer belongs to the token it was asked for.
          if (this.draft.token !== token) return;
          if (!data || data.error || !Array.isArray(data.stores)) {
            this.rejected = true;
            return;
          }
          receiveStores(this.draft, data.stores);
          this.$emit("edit");
        })
        // The provider's own message can repeat the token, so it is not shown.
        .catch(() => {
          this.rejected = true;
        })
        .finally(() => {
          this.looking = false;
        });
    },
  },
};
</script>

<style lang="scss" scoped>
.b-printify-access {
  &__token {
    max-width: 620px;
    .v-btn {
      height: 44px;
      :deep(.v-btn__content) {
        gap: 7px;
      }
    }
  }
  h3 {
    margin: 20px 0 0;
    font-size: 13px;
    font-weight: 600;
    line-height: 20px;
  }
  h3 + p {
    margin: 1px 0 10px;
    color: var(--sd-modern-muted);
    font-size: 12.5px;
    line-height: 19px;
  }
  .sd-modern-notice {
    margin-block-start: 14px;
    font-size: 13px;
    line-height: 20px;
  }
}
</style>
