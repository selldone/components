<!--
  - Copyright (c) 2023-2024. Selldone® Business OS™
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
  <tr class="text-start">
    <td>
      <v-icon v-if="sub" class="ms-5 flip-ltr" color="black"
        >keyboard_return
      </v-icon>

      <img
        class="mx-2"
        height="24"
        src="../../../../../assets/icons/gift-card.svg"
      />
      {{ $t("process_center.payment_widget.gift_card") }}
    </td>
    <td class="text-left">
      <u-price
        :amount="-giftcard.amount"
        :currency="giftcard.currency"
      ></u-price>
    </td>
    <td>
      {{ formatCard(giftcard.number) }}

      <v-chip
        v-if="giftcard.vitem_id"
        color="#948"
        size="x-small"
        variant="tonal"
        prepend-icon="paid"
        class="ms-1"
      >
        {{$t('global.commons.purchased')}}
      </v-chip>
      <v-chip
        v-else-if="giftcard.vitem_id === null"
        color="#009688"
        size="x-small"
        variant="tonal"
        prepend-icon="card_giftcard"
        class="ms-1"
        >{{$t('global.commons.giveaway')}}
      </v-chip>
    </td>
    <td>
      <div :class="{ 'b-order-payment-giftcard__details': modern }">
        <div :title="getFromNowString(giftcard.expire_at)">
          <small>{{ $t("global.commons.expire_at") }}</small>
          <span class="small ms-1">{{ getLocalDateString(giftcard.expire_at) }}</span>
        </div>
        <router-link
          v-if="modern && !readonly"
          class="b-order-payment-giftcard__management"
          :to="managementRoute"
          target="_blank"
          rel="noopener noreferrer"
        >
          <span class="b-order-payment-giftcard__management-label">
            {{ $t("global.commons.management") }}
            <v-icon size="14" aria-hidden="true">north_east</v-icon>
          </span>
          <v-tooltip
            :text="$t('process_center.modern.payment_gift_card_link_help')"
            activator="parent" location="top" open-on-focus :persistent="false"
            content-class="sd-modern-tooltip text-start"
          />
        </router-link>
        <div v-else-if="!modern && !readonly" class="my-1">
          <v-btn class="nbt" size="x-small" target="_blank" :to="managementRoute">
            {{ $t("global.commons.management") }}
            <v-icon end size="small">launch</v-icon>
          </v-btn>
        </div>
      </div>
    </td>
  </tr>
</template>

<script lang="ts">
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import AccountMixin from "@selldone/components-vue/mixin/account/AccountMixin.ts";

export default {
  name: "BOrderPaymentRowGiftcard",
  mixins: [DateMixin,AccountMixin],

  props: {
    readonly: Boolean,
    giftcard: {
      require: true,
    },
    sub: {
      default: false,
      type: Boolean,
    },
    modern: { type: Boolean, default: false },
  },
  computed: {
    managementRoute() {
      return {
        name: "AdminGiftCardManagementPage",
        params: { gift_card_type_id: this.giftcard.type_id },
      };
    },
  },
};
</script>

<style scoped>
.b-order-payment-giftcard__details {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 10px;
}

.b-order-payment-giftcard__management {
  display: inline-flex;
  align-items: center;
  color: rgb(var(--v-theme-primary));
  font-size: 11px;
  font-weight: 500;
  text-decoration: none;
}

.b-order-payment-giftcard__management-label {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  border-block-end: 1px solid currentColor;
}

@media (max-width: 680px), (pointer: coarse) {
  .b-order-payment-giftcard__management {
    min-block-size: 44px;
  }
}
</style>
