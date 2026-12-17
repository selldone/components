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
  Account access for a service without an add-on: the fields its catalog entry
  defines, then the sign-in explainer when the merchant finishes at the provider.
-->
<template>
  <div class="b-connect-access">
    <div
      v-if="fields.length"
      class="b-connect-access__fields"
      :class="{ 'b-connect-access__fields--wide': fields.length > 4 }"
    >
      <connect-setup-field
        v-for="item in fields"
        :key="item.name"
        v-model="params[item.name]"
        :label="item.title"
        :hint="item.hint"
        :error="rejectedField === item.name ? rejectedText : null"
        :secret="isSecretField(item)"
        :code="isSecretField(item) || item.name === 'endpoint'"
        :readonly="disabled"
        @update:model-value="$emit('edit')"
      />
    </div>
    <connect-setup-privacy v-if="hasSecret" :name="connect.name" />
    <connect-setup-redirect
      v-if="redirect"
      :class="{ 'b-connect-access__redirect': fields.length }"
      :shop="shop"
      :connect="connect"
    />
  </div>
</template>

<script lang="ts">
import ConnectSetupField from "./ConnectSetupField.vue";
import ConnectSetupPrivacy from "./ConnectSetupPrivacy.vue";
import ConnectSetupRedirect from "./ConnectSetupRedirect.vue";
import {
  credentialFields,
  isSecretField,
  textFields,
} from "../connectSetup.ts";

export default {
  name: "ConnectSetupAccess",
  components: { ConnectSetupField, ConnectSetupPrivacy, ConnectSetupRedirect },
  emits: ["edit"],
  props: {
    shop: { type: Object, required: true },
    connect: { type: Object, required: true },
    /** The setup form: field values are written here by name. */
    params: { type: Object, required: true },
    disabled: { type: Boolean, default: false },
    /** The provider turned the details down. */
    rejected: { type: Boolean, default: false },
  },
  computed: {
    fields() {
      return textFields(this.connect);
    },
    redirect() {
      return !this.connect.direct_setup;
    },
    hasSecret() {
      return this.fields.some(isSecretField);
    },
    /** The server never says which value was wrong; one key means it was that one. */
    rejectedField() {
      const keys = credentialFields(this.connect);
      return this.rejected && keys.length === 1 ? keys[0].name : null;
    },
    rejectedText() {
      return this.$t("shop_connect.onboarding.setup.rejected_field", {
        name: this.connect.name,
      });
    },
  },
  methods: { isSecretField },
};
</script>

<style lang="scss" scoped>
.b-connect-access {
  &__fields {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 14px 16px;
    max-width: 520px;
  }
  &__redirect {
    margin-block-start: 18px;
  }
  @media (min-width: 700px) {
    // A long form reads better in two columns.
    &__fields--wide {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      max-width: none;
    }
  }
}
</style>
