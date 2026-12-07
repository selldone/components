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
  <v-menu
    v-if="compact"
    :close-on-content-click="false"
    location="bottom start"
    offset="4"
    open-on-click
    open-on-focus
    open-on-hover
  >
    <template v-slot:activator="{ props: activatorProps }">
      <v-btn
        :aria-label="account.account_name || formatCard(account.account_number)"
        v-bind="activatorProps"
        class="ma-1"
        :color="activatorColor"
        height="40"
        size="small"
        variant="text"
      >
        <v-icon start>wallet</v-icon>
        {{
          account.account_name?.limitWords(2) ||
          formatCard(account.account_number)
        }}
        <v-icon end>expand_more</v-icon>
      </v-btn>
    </template>

    <v-card class="b-account-box__menu pa-3 text-start" rounded="xl">
      <div class="b-account-box__menu-header">
        <v-btn
          v-if="!readonly && USER().id === account.user_id"
          :to="{
            name: 'BPageAccountTransactions',
            params: { account_number: account.account_number },
          }"
          class="b-account-box__menu-link"
          color="primary"
          height="auto"
          rel="noopener noreferrer"
          size="small"
          target="_blank"
          variant="text"
        >
          <v-icon size="16" aria-hidden="true">wallet</v-icon>
          <span>{{ account.account_name || formatCard(account.account_number) }}</span>
          <v-icon size="16" aria-hidden="true">open_in_new</v-icon>
          <v-tooltip
            :text="$t('process_center.modern.payment_wallet_link_help')"
            activator="parent" location="top" open-on-focus :persistent="false"
            content-class="sd-modern-tooltip text-start"
          />
        </v-btn>
        <div v-else class="b-account-box__menu-identity font-weight-bold">
          <v-icon size="16" aria-hidden="true">wallet</v-icon>
          <span>{{ account.account_name || formatCard(account.account_number) }}</span>
        </div>
        <span class="b-account-box__menu-currency">
          <u-currency-icon :currency="account.currency" flag />
          <b>{{ account.currency }}</b>
        </span>
      </div>

      <div class="font-weight-bold my-2">
        {{ formatCard(account.account_number) }}
      </div>

      <div>
        <small class="d-block">{{ $t("account_list.free_balance") }}</small>
        <u-price
          :amount="account.balance - account.locked"
          :currency="account.currency"
        ></u-price>
      </div>
    </v-card>
  </v-menu>

  <span
    v-else
    class="d-flex align-start flex-grow-1 w-100 text-start flex-wrap"
  >
    <div>
      <div class="d-flex align-center">
        <u-currency-icon
          :currency="account.currency"
          class="mx-1"
          flag
        ></u-currency-icon>
        <b class="mx-1">{{ account.currency }}</b>
      </div>
      <v-icon class="me-1" size="small">wallet</v-icon>
      <b class="text-subtitle-2" title="Account Number">{{
        formatCard(account.account_number)
      }}</b>
    </div>

    <v-spacer></v-spacer>
    <span class="mx-2 flex-grow-1">
      <small class="d-block">{{ $t("account_list.free_balance") }} </small>
      <u-price
        :amount="account.balance - account.locked"
        :currency="account.currency"
      ></u-price>
    </span>

    <span class="mx-2 flex-grow-1">
      <small class="d-block"> {{ $t("account_list.account_name") }}</small>
      <div v-if="readonly || USER().id === account.user_id">
        <v-btn
          v-if="!readonly"
          :to="{
            name: 'BPageAccountTransactions',
            params: { account_number: account.account_number },
          }"
          class="tnt"
          color="primary"
          size="small"
          title="See account detail and transactions."
          variant="text"
          >{{ account.account_name }}
          <v-icon class="ms-1" size="small">open_in_new</v-icon></v-btn
        >
        <div v-else class="text-subtitle-2 d-flex align-center">
          <v-icon class="me-1" size="small">wallet</v-icon>
          {{ account.account_name }}
        </div>
      </div>
      <div v-else>
        <div class="text-subtitle-2 d-flex align-center">
          <v-avatar class="avatar-gradient -thin -user me-1" size="24">
            <v-img :src="getUserAvatar(account.user_id)" />
          </v-avatar>

          {{ account.account_name }}
        </div>
        <small>You are not the wallet owner!</small>
      </div>
    </span>
  </span>
</template>

<script lang="ts">
import UCurrencyIcon from "../../../ui/currency/icon/UCurrencyIcon.vue";
import AccountMixin from "@selldone/components-vue/mixin/account/AccountMixin.ts";

export default {
  name: "BAccountBox",
  mixins: [AccountMixin],
  components: { UCurrencyIcon },
  props: {
    account: { required: true },
    compact: Boolean,
    readonly: Boolean,
    activatorColor: { type: String, default: "primary" },
  },

  data: () => ({}),

  watch: {},

  created() {},
};
</script>

<style scoped lang="scss">
.b-account-box__menu {
  inline-size: min(280px, calc(100vw - 24px));
}

.b-account-box__menu-header {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 8px;
  overflow-wrap: anywhere;
}

.b-account-box__menu-link,
.b-account-box__menu-identity {
  flex: 1 1 160px;
  min-inline-size: 0;
  max-inline-size: 100%;
}

.b-account-box__menu-link {
  min-block-size: 40px;
  padding: 6px;
  text-align: start;

  :deep(.v-btn__content) {
    justify-content: flex-start;
    gap: 6px;
    min-inline-size: 0;
    white-space: normal;
  }

  @media (pointer: coarse), (max-width: 600px) {
    min-block-size: 44px;
  }
}

.b-account-box__menu-identity,
.b-account-box__menu-currency {
  display: flex;
  align-items: center;
  gap: 6px;
}

.b-account-box__menu-link :deep(.v-icon),
.b-account-box__menu-identity > .v-icon,
.b-account-box__menu-currency {
  flex-shrink: 0;
}
</style>
