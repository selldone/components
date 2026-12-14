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

<!--
  Add payout: the one payout editor of the Wallets ("Pay vendor") and Payouts
  ("Add payout") tabs. Modern: a 960px dialog with the vendor's wallet now and
  after, and a confirm tick above the balance (allowed, never blocked).
  Without `modern` it keeps the older full-page form.
-->
<template>
  <v-card
    flat
    :class="{ 'b-payout-dialog b-vendor-payout-add--modern': modern }"
  >
    <header v-if="modern" class="b-payout-dialog__head">
      <div class="b-payout-dialog__heading">
        <h2 class="b-payout-dialog__title">{{ t("title") }}</h2>
        <p class="b-payout-dialog__sub">{{ t("subtitle") }}</p>
      </div>
      <v-btn
        icon
        variant="text"
        class="sd-modern-icon-button b-payout-dialog__close"
        :aria-label="$t('global.actions.close')"
        :disabled="busy"
        @click="close"
      >
        <v-icon aria-hidden="true">close</v-icon>
        <v-tooltip
          activator="parent"
          location="top"
          open-on-focus
          content-class="sd-modern-tooltip text-start"
          >{{ $t("global.actions.close") }}</v-tooltip
        >
      </v-btn>
    </header>
    <v-card-text :class="{ 'b-payout-dialog__body': modern }">
      <div v-if="modern" class="b-vendor-payout-add__grid">
        <div class="b-vendor-payout-add__form">
          <!-- ▃▃▃▃▃▃▃▃▃▃▃▃▃ Vendor and currency ▃▃▃▃▃▃▃▃▃▃▃▃▃ -->
          <b-vendor-payout-vendor-field
            v-model="picked_vendor"
            :shop="shop"
            :disabled="busy"
          />
          <div>
            <span id="b-payout-add-currency" class="b-payout-dialog__label">{{
              t("currency.label")
            }}</span>
            <div
              role="radiogroup"
              aria-labelledby="b-payout-add-currency"
              class="b-vendor-payout-add__currencies"
            >
              <button
                v-for="code in currencyChoices"
                :key="code"
                type="button"
                role="radio"
                :aria-checked="String(code === currency)"
                class="b-vendor-payout-add__currency"
                :disabled="busy"
                @click="currency = code"
              >
                <b-vendor-payout-mark kind="currency" :currency="code" />
                <span class="b-vendor-payout-add__currency-copy">
                  <b>{{ code }}</b>
                  <small>{{ walletLine(code) }}</small>
                </span>
                <v-icon
                  v-if="code === currency"
                  size="15"
                  color="primary"
                  aria-hidden="true"
                  >check</v-icon
                >
              </button>
            </div>
            <p class="b-payout-dialog__field-hint">
              {{ t("currency.hint", { currency }) }}
            </p>
          </div>

          <!-- ▃▃▃▃▃▃▃▃▃▃▃▃▃ Payment method ▃▃▃▃▃▃▃▃▃▃▃▃▃ -->
          <div :aria-busy="busy_fetch">
            <h3 class="b-payout-dialog__section-title">
              {{ t("method.title") }}
            </h3>
            <p v-if="!vendor_id" class="b-payout-dialog__field-hint">
              <v-icon size="14" aria-hidden="true">info_outline</v-icon
              >{{ t("method.pick_vendor") }}
            </p>
            <div
              v-else-if="options_error"
              class="b-payout-dialog__notice"
              role="alert"
            >
              <v-icon size="16" aria-hidden="true">error_outline</v-icon>
              <span class="b-payout-dialog__notice-body">{{
                t("method.error")
              }}</span>
              <v-btn
                class="sd-modern-button sd-modern-button--compact"
                variant="text"
                :loading="busy_fetch"
                @click="fetchAvailablePaymentMethods"
                >{{ t("method.retry") }}</v-btn
              >
            </div>
            <v-progress-linear
              v-else-if="busy_fetch && !options.length"
              indeterminate
              height="2"
              color="primary"
            />
            <div
              v-else
              role="radiogroup"
              :aria-label="t('method.title')"
              class="b-vendor-payout-add__methods"
            >
              <div
                v-for="option in options"
                :key="option.code"
                role="radio"
                tabindex="0"
                :aria-checked="String(option.code === selected_option)"
                class="b-vendor-payout-add__method"
                @click="selected_option = option.code"
                @keydown.enter.space.prevent="selected_option = option.code"
              >
                <span class="b-vendor-payout-add__radio" aria-hidden="true"
                  ><i></i
                ></span>
                <b-vendor-payout-mark
                  :kind="option.code === 'bank' ? 'bank' : 'stripe'"
                  :size="30"
                />
                <span class="b-vendor-payout-add__method-copy">
                  <b
                    >{{ methodTitle(option) }}
                    <span
                      v-if="option.code !== 'bank'"
                      class="b-vendor-payout-add__live"
                      ><i
                        class="sd-modern-status__dot"
                        :class="
                          option.livemode
                            ? 'sd-modern-status__dot--success'
                            : 'sd-modern-status__dot--warning'
                        "
                      ></i
                      >{{ t(option.livemode ? "method.live" : "method.test") }}</span
                    ></b
                  >
                  <small>{{ methodDescription(option) }}</small>
                  <span
                    v-if="option.code !== 'bank' && option.code === selected_option"
                    class="b-vendor-payout-add__provider"
                    @click.stop
                  >
                    <span class="b-vendor-payout-add__provider-head">
                      <b>{{ t("stripe.balance", { currency }) }}</b>
                      <span>{{ t("stripe.reported") }}</span>
                      <span class="b-payout-dialog__spacer"></span>
                      <button
                        type="button"
                        class="b-vendor-payout-add__refresh"
                        :disabled="busy_fetch"
                        @click="fetchAvailablePaymentMethods(true)"
                      >
                        <v-icon size="13" aria-hidden="true">refresh</v-icon
                        >{{ t("stripe.refresh") }}
                      </button>
                    </span>
                    <span
                      v-if="providerBalance"
                      class="b-vendor-payout-add__provider-grid"
                    >
                      <span v-for="part in PROVIDER_PARTS" :key="part.key">
                        <small class="b-payout-dialog__caption">{{
                          t(`stripe.${part.key}`)
                        }}</small>
                        <strong
                          ><bdi>{{
                            format(providerBalance[part.field])
                          }}</bdi></strong
                        >
                        <small>{{ t(`stripe.${part.key}_note`) }}</small>
                      </span>
                    </span>
                    <small v-else>{{ t("stripe.unavailable", { currency }) }}</small>
                    <small v-if="!option.livemode" class="b-payout-dialog__field-hint--amber">{{
                      t("stripe.test_mode")
                    }}</small>
                  </span>
                </span>
              </div>
              <p
                v-if="loadedOptions && !hasProvider"
                class="b-payout-dialog__field-hint b-vendor-payout-add__no-stripe"
              >
                <v-icon size="14" aria-hidden="true">info_outline</v-icon
                >{{ t("method.stripe_later") }}
              </p>
            </div>
            <details
              v-if="selected_option === 'bank' && selected_vendor"
              class="b-vendor-payout-add__disclosure"
            >
              <summary>
                <v-icon size="17" aria-hidden="true">account_balance</v-icon>
                <span
                  >{{ t("bank.title")
                  }}<span class="b-vendor-payout-add__muted">
                    · {{ t("bank.sub") }}</span
                  ></span
                >
                <v-icon size="16" aria-hidden="true">expand_more</v-icon>
              </summary>
              <p v-if="!selected_vendor.bank" class="b-payout-dialog__field-hint">
                {{ t("bank.none") }}
              </p>
              <b-vendor-payout-bank-info
                :vendor="selected_vendor"
                class="b-vendor-payout-add__bank-info"
              />
            </details>
          </div>

          <!-- ▃▃▃▃▃▃▃▃▃▃▃▃▃ Amount ▃▃▃▃▃▃▃▃▃▃▃▃▃ -->
          <div class="b-vendor-payout-add__amount-row">
            <div class="b-vendor-payout-add__amount-field">
              <u-price-input
                v-model="amount"
                :currency="currency"
                :prefix="symbol"
                :suffix="currency"
                :label="t(isProvider ? 'amount.transfer' : 'amount.bank')"
                :disabled="busy"
                variant="underlined"
                class="b-payout-dialog__amount"
                update-on-input
                hide-details
              />
              <p
                class="b-payout-dialog__field-hint"
                :class="{ 'b-payout-dialog__field-hint--amber': over }"
                aria-live="polite"
              >
                {{ amountHint }}
              </p>
            </div>
            <v-btn
              v-if="canFullBalance"
              class="b-payout-dialog__small-button b-vendor-payout-add__full"
              variant="outlined"
              :disabled="busy"
              @click="amount = walletBalance"
              >{{ t("amount.full", { amount: format(walletBalance) }) }}</v-btn
            >
          </div>

          <b-vendor-payout-wallet-effect
            v-if="vendor_id"
            :vendor="picked_vendor"
            :currency="currency"
            :before="walletsLoaded ? walletBalance : null"
            :after="walletsLoaded ? afterBalance : null"
            :wallet-id="wallets[currency]?.id || null"
            :title="t('wallet.title')"
            :note="walletNote"
          />

          <div
            v-if="over"
            class="b-payout-dialog__notice b-vendor-payout-add__over"
            role="group"
          >
            <v-icon size="16" aria-hidden="true">warning_amber</v-icon>
            <div class="b-payout-dialog__notice-body">
              <b>{{ t("over.title", { vendor: vendorName }) }}</b>
              {{ t("over.text") }}
              <label class="b-vendor-payout-add__confirm">
                <v-checkbox-btn
                  v-model="over_confirmed"
                  color="primary"
                  density="compact"
                  :disabled="busy"
                />
                <span>{{ t("over.confirm", { amount: format(overAmount) }) }}</span>
              </label>
            </div>
          </div>

          <!-- ▃▃▃▃▃▃▃▃▃▃▃▃▃ Note ▃▃▃▃▃▃▃▃▃▃▃▃▃ -->
          <div>
            <label for="b-payout-add-note" class="b-payout-dialog__label">{{
              t("note.label")
            }}</label>
            <v-textarea
              id="b-payout-add-note"
              v-model="note"
              :disabled="busy"
              class="b-payout-dialog__note-box"
              variant="outlined"
              rows="2"
              auto-grow
              hide-details
              dir="auto"
            />
            <p class="b-payout-dialog__seen">
              <v-icon size="14" aria-hidden="true">visibility</v-icon
              >{{
                t(isProvider ? "note.seen_stripe" : "note.seen", {
                  vendor: vendorName || t("note.the_vendor"),
                })
              }}
            </p>
            <div class="b-payout-dialog__suggestions">
              <span>{{ t("note.suggestions") }}</span>
              <button
                v-for="key in NOTE_SUGGESTIONS"
                :key="key"
                type="button"
                class="b-payout-dialog__suggestion"
                :disabled="busy"
                @click="note = t(`note.${key}`)"
              >
                {{ t(`note.${key}`) }}
              </button>
            </div>
          </div>
        </div>

        <!-- ▃▃▃▃▃▃▃▃▃▃▃▃▃ Summary ▃▃▃▃▃▃▃▃▃▃▃▃▃ -->
        <aside
          class="b-vendor-payout-add__summary"
          :aria-label="t('summary.title')"
          aria-live="polite"
        >
          <h3 class="b-payout-dialog__caption b-vendor-payout-add__summary-title">
            {{ t("summary.title") }}
          </h3>
          <dl>
            <div>
              <dt>{{ t("summary.vendor") }}</dt>
              <dd>
                <template v-if="picked_vendor"
                  ><b-vendor-payout-mark
                    kind="vendor"
                    :vendor="picked_vendor"
                    :size="18"
                  /><span dir="auto">{{ picked_vendor.name }}</span></template
                ><template v-else>—</template>
              </dd>
            </div>
            <div>
              <dt>{{ t("summary.method") }}</dt>
              <dd>
                {{ methodLabel }}
                <span
                  v-if="isProvider && selected_option_obj"
                  class="b-vendor-payout-add__live"
                  ><i
                    class="sd-modern-status__dot"
                    :class="
                      selected_option_obj.livemode
                        ? 'sd-modern-status__dot--success'
                        : 'sd-modern-status__dot--warning'
                    "
                  ></i
                  >{{
                    t(selected_option_obj.livemode ? "method.live" : "method.test")
                  }}</span
                >
              </dd>
            </div>
            <div>
              <dt>{{ t("summary.amount") }}</dt>
              <dd><bdi>{{ format(displayAmount) }}</bdi></dd>
            </div>
            <div>
              <dt>{{ t("summary.entry") }}</dt>
              <dd><bdi>{{ format(-displayAmount) }}</bdi></dd>
            </div>
            <div>
              <dt>{{ t("summary.after") }}</dt>
              <dd
                :class="{
                  'b-payout-dialog__red': walletsLoaded && afterBalance < 0,
                }"
              >
                <bdi>{{ walletsLoaded && vendor_id ? format(afterBalance) : "—" }}</bdi>
              </dd>
            </div>
          </dl>
          <hr />
          <h3 class="b-payout-dialog__caption b-vendor-payout-add__summary-title">
            {{ t("summary.happens") }}
          </h3>
          <ol>
            <li v-for="(step, index) in happens" :key="index">
              <span aria-hidden="true">{{ $n(index + 1) }}</span>
              <span>
                <i18n-t
                  v-if="step.state"
                  :keypath="`marketplace_payouts_list.dialog.${step.key}`"
                  tag="span"
                  scope="global"
                >
                  <template #vendor>{{ vendorName || t("note.the_vendor") }}</template>
                  <template #state
                    ><b>{{ t("summary.awaiting") }}</b></template
                  >
                </i18n-t>
                <template v-else>{{ step.text }}</template>
              </span>
            </li>
          </ol>
          <p class="b-vendor-payout-add__footnote">{{ t("summary.footnote") }}</p>
        </aside>
      </div>
      <template v-else>
      <!-- ███████████████████████ Select vendor ███████████████████████ -->

      <div :class="modern ? 'b-vendor-payout-add__group' : 'widget-box mb-5'">
        <u-widget-header
          :class="{ 'sd-modern-form-header': modern }"
          icon="store"
          :title="$t('vendor_payout_add.vendor.title')"
        ></u-widget-header>

        <v-list-subheader>
          {{ $t(modern ? 'marketplace_wallets.payout.vendor_help' : 'vendor_payout_add.vendor.subtitle') }}
        </v-list-subheader>

        <!-- Visual fund flow -->
        <div v-if="!modern" class="text-center d-flex align-center justify-center" dir="ltr">
          <div class="min-width-100">
            <v-icon>wallet</v-icon>
            <small class="d-block">{{
              $t("vendor_payout_add.vendor_wallet")
            }}</small>
          </div>
          <v-icon class="mb-4">trending_flat</v-icon>
          <div class="min-width-100">
            <v-icon>account_balance</v-icon>
            <small class="d-block"
              >{{ $t("vendor_payout_add.vendor_bank_account") }}
            </small>
          </div>
        </div>

        <b-vendor-input
          v-model="vendor_id"
          :disabled="!!payment"
          :shop="shop"
          :class="{ 'sd-modern-underlined-field': modern }"
          :variant="modern ? 'underlined' : undefined"
          :label="modern ? $t('global.commons.vendor') : undefined"
          clearable
          :placeholder="$t('vendor_payout_add.inputs.vendor.placeholder')"
          @click:clear="vendor_id = null"
        ></b-vendor-input>

        <u-loading-progress v-if="busy_fetch"></u-loading-progress>
        <p v-if="modern && !payment && vendor_id" class="b-vendor-payout-add__help">{{ $t('marketplace_wallets.payout.method_help') }}</p>

        <u-smart-select
          v-if="!payment"
          v-model="selected_option"
          :items="options"
          class="my-3"
          :class="{ 'sd-modern-smart-select': modern }"
          :border="modern"
          :accessible="modern"
          :loading="modern && busy_fetch"
          :disabled="modern && (busy || busy_delete)"
          item-description="description"
          item-icon="icon"
          item-image="image"
          item-text="title"
          item-value="code"
        >
          <template v-slot:append-title="{ item }">
            <span v-if="modern && !item.livemode" class="sd-modern-status sd-modern-status--plain ms-2">
              <span class="sd-modern-status__dot sd-modern-status__dot--warning"></span>{{ $t('global.commons.debug') }}
            </span>
            <v-chip
              v-else-if="!item.livemode"
              class="mx-1 pa-1"
              color="amber"
              label
              size="x-small"
              variant="flat"
              >{{ $t("global.commons.debug") }}
            </v-chip>
          </template>
          <template v-slot:description="{ item }">
            <div v-if="item.balances?.length">
              <v-chip
                v-for="b in item.balances"
                :key="b.currency"
                class="me-2"
                :color="modern ? undefined : '#111'"
                size="small"
                :variant="modern ? 'text' : 'flat'"
              >
                <u-currency-icon
                  :currency="b.currency"
                  class="ms-n3"
                  flag-only
                  small
                ></u-currency-icon>
                <u-price :amount="b.amount" :currency="b.currency"></u-price>

                <v-tooltip
                  activator="parent"
                  :content-class="modern ? 'sd-modern-tooltip text-start' : 'bg-black text-start'"
                  :location="modern ? 'top' : 'bottom'"
                  :max-width="modern ? undefined : 320"
                  :open-on-focus="modern"
                  :open-on-click="modern"
                >
                  <div class="d-flex align-center">
                    <v-img
                      :height="24"
                      :src="getShopImagePath(item.image)"
                      :width="24"
                      class="me-2"
                    ></v-img>
                    {{ modern ? $t('marketplace_wallets.payout.provider_balance_help') : 'Available fund in your connected account.' }}
                  </div>

                  <u-price
                    :amount="b.amount"
                    :currency="b.currency"
                    medium
                  ></u-price>

                  <u-currency-icon
                    :currency="b.currency"
                    class="ms-2 float-end"
                    flag
                  ></u-currency-icon>
                </v-tooltip>
              </v-chip>
            </div>
          </template>
        </u-smart-select>
        <v-btn
          v-if="!payment /*Not edit mode!*/"
          class="tnt"
          :class="{ 'sd-modern-button sd-modern-button--inline': modern }"
          :aria-pressed="modern ? with_balance : undefined"
          variant="text"
          @click="with_balance = !with_balance"
        >
          <v-icon
            :color="modern ? undefined : with_balance ? 'green' : null"
            class="me-1"
            size="x-small"
            >circle
          </v-icon>
          {{
            with_balance
              ? $t(modern ? 'marketplace_wallets.payout.with_balance' : 'vendor_payout_add.with_balance')
              : $t(modern ? 'marketplace_wallets.payout.without_balance' : 'vendor_payout_add.without_balance')
          }}

          <v-tooltip
            activator="parent"
            :location="modern ? 'top' : 'bottom'"
            :content-class="modern ? 'sd-modern-tooltip text-start' : 'bg-black text-start'"
            :max-width="modern ? undefined : 320"
            :open-on-focus="modern"
            :open-on-click="modern"
          >
            {{ $t(modern ? 'marketplace_wallets.payout.balance_help' : 'vendor_payout_add.with_balance_tooltip') }}
          </v-tooltip>
        </v-btn>
      </div>
      <!-- ███████████████████████ Transfer Mode > Bank ███████████████████████ -->

      <div v-if="selected_option === 'bank'" :class="modern ? 'b-vendor-payout-add__group' : 'widget-box mb-5'">
        <u-widget-header
          :class="{ 'sd-modern-form-header': modern }"
          icon="account_balance"
          :title="$t('vendor_payout_add.bank_transfer.title')"
        >
        </u-widget-header>

        <v-list-subheader>
          {{ $t(modern ? 'marketplace_wallets.payout.bank_help' : 'vendor_payout_add.bank_transfer.subtitle') }}
        </v-list-subheader>

        <u-pods-panel>
          <u-pod-node
            icon="business"
            :title="$t('global.commons.you')"
          ></u-pod-node>
          <u-pod-wire forward></u-pod-wire>
          <u-pod-node
            icon="account_balance"
            :title="$t('vendor_payout_add.vendor_bank')"
          ></u-pod-node>
        </u-pods-panel>

        <b-vendor-payout-bank-info
          v-if="selected_vendor"
          :vendor="selected_vendor"
          class="mt-2"
        ></b-vendor-payout-bank-info>
      </div>
      <!-- ███████████████████████ Transfer Mode > External services ███████████████████████ -->

      <div
        v-else-if="selected_option_obj && selected_vendor"
        :class="modern ? 'b-vendor-payout-add__group' : 'widget-box mb-5'"
      >
        <u-widget-header
          :class="{ 'sd-modern-form-header': modern }"
          :src="getShopImagePath(selected_option_obj.image)"
          :title="selected_option_obj.title"
        >
        </u-widget-header>

        <v-list-subheader
          >{{ selected_option_obj.description }}
        </v-list-subheader>

        <u-pods-panel>
          <u-pod-node
            icon="business"
            :title="$t('global.commons.you')"
          ></u-pod-node>
          <u-pod-wire forward></u-pod-wire>
          <u-pod-node
            :icon="selected_option_obj.icon"
            :image="selected_option_obj.image"
            :title="`${$t('global.commons.vendor')} ${selected_option_obj.title}`"
          >
          </u-pod-node>
        </u-pods-panel>

        <v-list-subheader v-if="!selected_option_obj.livemode" :class="{ 'sd-modern-notice': modern }">
          <v-icon class="me-1" color="orange">warning</v-icon>
          {{ $t(modern ? 'marketplace_wallets.payout.debug_help' : 'vendor_payout_add.gateway_in_debug_mode_warning') }}
        </v-list-subheader>

        <u-text-value-box
          v-for="b in selected_option_obj.balances"
          :key="b.currency"
          :label="b.currency"
          :title="modern ? $t('marketplace_wallets.payout.provider_balance_title', { provider: selected_option_obj.title }) : `My balance in the ${selected_option_obj.title}.`"
          :class="{ 'b-vendor-payout-add__balances': modern }"
          vb50
        >
          <div class="d-flex align-center justify-content-around">
            <small>{{ modern ? $t('marketplace_wallets.payout.available') : 'Avail.' }} </small>
            <u-price
              :amount="b.amount"
              :currency="b.currency"
              class="me-2"
            ></u-price>
            <v-spacer></v-spacer>
            <small>{{ modern ? $t('marketplace_wallets.payout.pending') : 'Pend.' }} </small>
            <u-price
              :amount="b.pending_amount"
              :currency="b.currency"
              class="me-2"
            ></u-price>
            <v-spacer></v-spacer>
            <small>{{ modern ? $t('marketplace_wallets.payout.reserved') : 'Res.' }} </small>
            <u-price
              :amount="b.reserved_amount"
              :currency="b.currency"
            ></u-price>
          </div>
        </u-text-value-box>

        <u-text-value-box
          v-for="(it, k) in selected_vendor.meta"
          :key="k"
          :label="getName(k)"
          vb50
          >{{ it }}
        </u-text-value-box>
      </div>
      <!-- ███████████████████████ Payment ███████████████████████ -->

      <div :class="[modern ? 'b-vendor-payout-add__group' : 'widget-box mb-5', { disabled: !selected_option }]">
        <u-widget-header
          :class="{ 'sd-modern-form-header': modern }"
          icon="paid"
          :title="$t('vendor_payout_add.payment.title')"
        ></u-widget-header>

        <v-list-subheader>
          {{ $t(modern ? 'marketplace_wallets.payout.amount_help' : 'vendor_payout_add.payment.subtitle') }}
        </v-list-subheader>

        <div :class="{ 'b-vendor-payout-add__amount-grid': modern }">
        <u-currency-input
          v-model="currency"
          :active-currencies="shop.currencies"
          :disabled="!!payment"
          :label="$t('global.commons.currency')"
          :return-object="false"
          variant="underlined"
          :class="{ 'sd-modern-underlined-field': modern }"
        ></u-currency-input>
        <u-price-input
          v-model="amount"
          :currency="currency"
          :disabled="!!payment"
          :label="$t('global.commons.amount')"
          class="strong-field"
          :class="{ 'sd-modern-underlined-field': modern }"
          variant="underlined"
        ></u-price-input>
        </div>

        <v-textarea
          v-model="note"
          :disabled="!!payment"
          :label="$t('global.commons.note')"
          append-inner-icon="sticky_note_2"
          auto-grow
          :hide-details="!modern"
          persistent-placeholder
          :placeholder="$t(modern ? 'marketplace_wallets.payout.note_placeholder' : 'vendor_payout_add.inputs.note.placeholder')"
          :messages="modern ? $t('marketplace_wallets.payout.note_help') : undefined"
          :class="{ 'sd-modern-underlined-field': modern }"
          rows="2"
          variant="underlined"
        >
        </v-textarea>
        <u-smart-suggestion
          v-if="!payment /*Only in add mode!*/"
          :samples="$tm('suggestions.vendor_payment.note')"
          @select="(v) => (note = v)"
        >
        </u-smart-suggestion>
      </div>

      <div v-if="payment?.reversal_detail?.length" :class="modern ? 'b-vendor-payout-add__group' : 'widget-box mb-5'">
        <u-widget-header
          :class="{ 'sd-modern-form-header': modern }"
          icon="history"
          :title="$t('vendor_payout_add.history.title')"
        ></u-widget-header>
        <v-list-subheader>
          {{ $t("vendor_payout_add.history.subtitle") }}
        </v-list-subheader>
        <b-vendor-payout-history :payment="payment"></b-vendor-payout-history>
      </div>
      <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Delete ▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

      <div v-if="payment" :class="modern ? 'b-vendor-payout-add__group sd-modern-critical' : 'widget-box mb-5'">
        <u-widget-header
          :class="{ 'sd-modern-form-header': modern }"
          icon="block"
          :title="$t('vendor_payout_add.refund.title')"
        ></u-widget-header>
        <v-list-subheader>
          {{ $t(modern ? 'marketplace_wallets.payout.refund_help' : 'vendor_payout_add.refund.subtitle') }}
        </v-list-subheader>

        <u-smart-toggle
          v-model="accept_delete"
          class="my-3"
          :color="modern ? 'error' : 'red'"
          :true-description="
            $t('vendor_payout_add.inputs.accept_refund.true_description')
          "
          :true-title="$t('vendor_payout_add.inputs.accept_refund.true_title')"
        ></u-smart-toggle>

        <div :class="modern ? 'b-vendor-payout-add__actions' : 'widget-buttons'">
          <v-btn
            :class="{ disabled: !accept_delete, 'sd-modern-button sd-modern-button--danger': modern }"
            :disabled="modern ? !accept_delete || busy_delete || busy : undefined"
            :loading="busy_delete"
            :color="modern ? 'error' : 'red'"
            :size="modern ? undefined : 'x-large'"
            :variant="modern ? 'elevated' : undefined"
            @click="remove"
          >
            <v-icon class="me-1">remove</v-icon>

            {{ $t("global.actions.refund") }}
          </v-btn>
        </div>
      </div>
      </template>
    </v-card-text>

    <footer v-if="modern" class="b-payout-dialog__foot">
      <p class="b-payout-dialog__hint">
        <v-icon size="15" aria-hidden="true">{{
          needsConfirm ? "warning_amber" : "info_outline"
        }}</v-icon
        ><span>{{ footerHint }}</span>
      </p>
      <v-btn
        class="sd-modern-button"
        variant="outlined"
        :disabled="busy"
        @click="close"
        >{{ $t("global.actions.cancel") }}</v-btn
      >
      <v-btn
        class="sd-modern-button sd-modern-button--primary"
        color="primary"
        variant="flat"
        :prepend-icon="isProvider ? 'swap_horiz' : 'save'"
        :disabled="!canSubmitModern"
        :loading="busy"
        @click="addPayment"
        >{{ t(isProvider ? "actions.transfer" : "actions.record") }}</v-btn
      >
    </footer>
    <v-card-actions v-else>
      <div class="widget-buttons">
        <v-btn size="x-large" variant="text" @click="close">
          <v-icon start>close</v-icon>
          {{ $t("global.actions.close") }}
        </v-btn>

        <v-btn
          v-if="!payment"
          :class="{ disabled: !vendor_id || !currency || !amount }"
          :loading="busy"
          color="primary"
          size="x-large"
          variant="elevated"
          @click="addPayment"
        >
          <template v-if="selected_option === 'bank'">
            <v-icon start>add</v-icon>
            {{ $t("global.actions.add") }}
          </template>
          <template v-else>
            <v-icon start>add</v-icon>
            {{
              $t("global.actions.transfer_fund", {
                provider: selected_option_obj?.title || "",
              })
            }}
          </template>
        </v-btn>
      </div>
    </v-card-actions>
  </v-card>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

import UPriceInput from "../../../../ui/price/input/UPriceInput.vue";
import UCurrencyInput from "../../../../ui/currency/input/UCurrencyInput.vue";
import BVendorInput from "../../../vendor/input/BVendorInput.vue";
import USmartSelect from "../../../../ui/smart/select/USmartSelect.vue";
import BVendorPayoutBankInfo from "../../../vendor/payout/bank-info/BVendorPayoutBankInfo.vue";
import UPodsPanel from "../../../../ui/pod/panel/UPodsPanel.vue";
import UPodNode from "../../../../ui/pod/node/UPodNode.vue";
import UPodWire from "../../../../ui/pod/wire/UPodWire.vue";
import UTextValueBox from "../../../../ui/text/value-box/UTextValueBox.vue";
import BVendorPayoutHistory from "../../../vendor/payout/history/BVendorPayoutHistory.vue";
import USmartToggle from "../../../../ui/smart/toggle/USmartToggle.vue";
import USmartSuggestion from "../../../../ui/smart/suggestion/USmartSuggestion.vue";
import UCurrencyIcon from "../../../../ui/currency/icon/UCurrencyIcon.vue";
import BVendorBox from "../../../vendor/box/BVendorBox.vue";
import DateMixin from "../../../../mixin/date/DateMixin.ts";
import BVendorPayoutVendorField from "./BVendorPayoutVendorField.vue";
import BVendorPayoutMark from "../wallet/BVendorPayoutMark.vue";
import BVendorPayoutWalletEffect from "../wallet/BVendorPayoutWalletEffect.vue";
import {
  currencySymbol,
  fetchVendorWallets,
  money,
  round,
} from "../wallet/vendorWallets";

const PROVIDER_PARTS = [
  { key: "available", field: "amount" },
  { key: "pending", field: "pending_amount" },
  { key: "reserved", field: "reserved_amount" },
];
const NOTE_SUGGESTIONS = ["suggestion_sales", "suggestion_remittance"];

export default {
  name: "BVendorPayoutAdd",
  mixins: [DateMixin],
  components: {
    BVendorBox,
    UCurrencyIcon,
    USmartSuggestion,
    USmartToggle,
    BVendorPayoutHistory,
    UTextValueBox,
    UPodWire,
    UPodNode,
    UPodsPanel,
    BVendorPayoutBankInfo,
    USmartSelect,
    BVendorInput,
    UCurrencyInput,
    UPriceInput,
    BVendorPayoutVendorField,
    BVendorPayoutMark,
    BVendorPayoutWalletEffect,
  },
  props: {
    modern: {
      type: Boolean,
      default: false,
    },
    shop: {
      required: true,
    },

    /** Older full-page form only: review a recorded payout. */
    payment: {},

    initialAmount: {},
    initialCurrency: {},
    initialVendor: {},
  },
  emits: ["add", "update:account", "close", "remove"],
  data: () => ({
    PROVIDER_PARTS,
    NOTE_SUGGESTIONS,

    busy: false,
    busy_delete: false,

    vendor_id: null,
    currency: null,
    amount: 0,

    note: null,

    accept_delete: false,

    options: [],
    selected_vendor: null,
    busy_fetch: false,
    options_error: false,
    optionsRequestId: 0,
    loadedOptions: false,
    selected_option: null,

    with_balance: !window.vendor_payment_options_fast_mode,

    // ▃▃▃▃▃▃▃▃▃▃▃▃▃ Modern: the vendor's wallets and the over-balance tick ▃▃▃▃▃▃▃▃▃▃▃▃▃
    picked_vendor: null, // { id, name, icon, enable }
    wallets: {}, // { USD: { id, balance } }
    walletsLoaded: false,
    walletsRequest: 0,
    over_confirmed: false,
  }),
  computed: {
    displayAmount() {
      return Number.isFinite(Number(this.amount)) ? Number(this.amount) : 0;
    },
    selected_option_obj() {
      return this.options?.find((x) => x.code === this.selected_option);
    },

    // ▃▃▃▃▃▃▃▃▃▃▃▃▃ Modern ▃▃▃▃▃▃▃▃▃▃▃▃▃
    vendorName() {
      return this.picked_vendor?.name || this.selected_vendor?.name || "";
    },
    /** The shop's currencies, plus any the vendor already has a wallet in. */
    currencyChoices() {
      const list = [...(this.shop?.currencies || [])];
      for (const code of Object.keys(this.wallets))
        if (!list.includes(code)) list.push(code);
      if (this.currency && !list.includes(this.currency)) list.push(this.currency);
      return list;
    },
    symbol() {
      return this.currency
        ? currencySymbol(this.currency, this.$i18n?.locale)
        : "";
    },
    isProvider() {
      return !!this.selected_option && this.selected_option !== "bank";
    },
    hasProvider() {
      return this.options.some((option) => option.code !== "bank");
    },
    providerBalance() {
      return (
        this.selected_option_obj?.balances?.find(
          (balance) => balance.currency === this.currency,
        ) || null
      );
    },
    /** No wallet yet counts as zero: the first payout opens it below zero. */
    walletBalance() {
      return Number(this.wallets[this.currency]?.balance || 0);
    },
    afterBalance() {
      return round(this.walletBalance - this.displayAmount, this.currency);
    },
    over() {
      return (
        !!this.vendor_id &&
        this.walletsLoaded &&
        this.displayAmount > 0 &&
        this.afterBalance < 0 &&
        this.displayAmount > this.walletBalance
      );
    },
    overAmount() {
      return round(this.displayAmount - this.walletBalance, this.currency);
    },
    needsConfirm() {
      return this.over && !this.over_confirmed;
    },
    canFullBalance() {
      return (
        !!this.vendor_id &&
        this.walletsLoaded &&
        this.walletBalance > 0 &&
        !this.over &&
        this.displayAmount !== this.walletBalance
      );
    },
    amountHint() {
      if (this.over)
        return this.t("amount.over", {
          over: this.format(this.overAmount),
          balance: this.format(this.walletBalance),
        });
      return this.t(this.isProvider ? "amount.hint_transfer" : "amount.hint_bank");
    },
    walletNote() {
      if (this.over)
        return this.t("wallet.note_negative", {
          vendor: this.vendorName,
          amount: this.format(-this.afterBalance),
        });
      return this.t(this.isProvider ? "wallet.note_transfer" : "wallet.note_bank");
    },
    methodLabel() {
      if (!this.selected_option_obj) return "—";
      return this.selected_option === "bank"
        ? this.t("summary.bank")
        : this.t("summary.stripe");
    },
    happens() {
      const amount = this.format(this.displayAmount);
      const vendor = this.vendorName || this.t("note.the_vendor");
      if (this.isProvider)
        return [
          { text: this.t("happens.stripe_1", { amount, vendor }) },
          { text: this.t("happens.stripe_2") },
          { text: this.t("happens.stripe_3") },
        ];
      return [
        { text: this.t("happens.bank_1", { amount }) },
        { text: this.t("happens.bank_2") },
        { key: "happens.bank_3", state: true },
      ];
    },
    footerHint() {
      if (this.needsConfirm) return this.t("footer.confirm");
      return this.t(this.isProvider ? "footer.transfer" : "footer.bank");
    },
    canSubmitModern() {
      return !!(
        !this.payment &&
        !this.busy &&
        !this.busy_fetch &&
        this.vendor_id &&
        this.selected_vendor?.id == this.vendor_id &&
        this.currency &&
        this.selected_option_obj &&
        this.walletsLoaded &&
        Number.isFinite(Number(this.amount)) &&
        Number(this.amount) > 0 &&
        !this.needsConfirm
      );
    },
  },

  watch: {
    payment() {
      this.assign();
    },
    vendor_id() {
      if (this.payment) return; // In view mode

      this.fetchAvailablePaymentMethods();
      if (this.modern) this.fetchWallets();
    },
    picked_vendor(vendor) {
      if (this.modern && vendor?.id !== this.vendor_id)
        this.vendor_id = vendor?.id || null;
    },
    with_balance(val) {
      window.vendor_payment_options_fast_mode = val;
      if (val) this.fetchAvailablePaymentMethods();
    },
    // A tick confirms one amount in one wallet.
    amount() {
      this.over_confirmed = false;
    },
    currency() {
      this.over_confirmed = false;
    },
  },

  created() {
    this.assign();
  },

  beforeUnmount() {
    this.optionsRequestId++;
    this.walletsRequest++;
  },

  methods: {
    t(key: string, values: Record<string, unknown> = {}) {
      return this.$t(`marketplace_payouts_list.dialog.${key}`, values);
    },
    format(value) {
      return money(value, this.currency, this.$i18n?.locale);
    },
    walletLine(code) {
      if (!this.vendor_id) return this.t("currency.pick_vendor");
      if (!this.walletsLoaded) return "…";
      const wallet = this.wallets[code];
      return wallet
        ? this.t("currency.balance", {
            amount: money(wallet.balance, code, this.$i18n?.locale),
          })
        : this.t("currency.no_wallet");
    },
    methodTitle(option) {
      return option.code === "bank"
        ? this.t("method.bank")
        : this.t("method.stripe", { provider: option.title });
    },
    methodDescription(option) {
      if (option.code !== "bank")
        return this.t("method.stripe_text", { vendor: this.vendorName });
      return this.t(this.hasProvider && this.isProvider ? "method.bank_short" : "method.bank_text");
    },
    close() {
      this.$emit("close");
    },
    fetchAvailablePaymentMethods(keepSelection = false) {
      const requestId = ++this.optionsRequestId;
      const previous = this.selected_option;
      this.options = [];
      this.selected_option = null;
      this.selected_vendor = null;
      this.options_error = false;
      this.loadedOptions = false;
      if (!this.vendor_id) {
        this.busy_fetch = false;
        return;
      }

      this.busy_fetch = true;

      axios
        .get(
          window.API.GET_SHOP_VENDOR_PAYMENT_OPTIONS(
            this.shop.id,
            this.vendor_id,
          ),
          {
            params: {
              // Modern: always show the provider balance; it is one call per dialog.
              with_balance: this.modern || this.with_balance,
            },
          },
        )
        .then(({ data }) => {
          if (requestId !== this.optionsRequestId) return;
          if (!data.error) {
            this.selected_vendor = data.vendor;
            this.options = data.options || [];
            this.loadedOptions = true;
            if (this.modern) {
              if (!this.picked_vendor && data.vendor)
                this.picked_vendor = {
                  id: data.vendor.id,
                  name: data.vendor.name,
                  icon: data.vendor.icon,
                  enable: data.vendor.enable,
                };
              const keep =
                keepSelection === true &&
                this.options.some((option) => option.code === previous);
              // Bank is always there; it is the safe first choice.
              this.selected_option = keep
                ? previous
                : this.options.find((option) => option.code === "bank")?.code ||
                  this.options[0]?.code ||
                  null;
            }
          } else {
            this.options_error = true;
            NotificationService.showErrorAlert(null, data.error_msg);
          }
        })
        .catch((error) => {
          if (requestId !== this.optionsRequestId) return;
          this.options_error = true;
          NotificationService.showLaravelError(error);
        })

        .finally(() => {
          if (requestId !== this.optionsRequestId) return;
          this.busy_fetch = false;
        });
    },
    fetchWallets() {
      const request = ++this.walletsRequest;
      this.wallets = {};
      this.walletsLoaded = false;
      if (!this.vendor_id) return;
      fetchVendorWallets(this.shop.id, this.vendor_id)
        .then((wallets) => {
          if (request !== this.walletsRequest) return;
          this.wallets = wallets;
          this.walletsLoaded = true;
        })
        .catch((error) => {
          if (request !== this.walletsRequest) return;
          // Unknown balance: no Full balance shortcut, and the tick check waits.
          NotificationService.showLaravelError(error);
        });
    },
    //――――――――――――――――――――――― Edit Vendor ―――――――――――――――――――――――

    assign() {
      // The reset must not reuse a request id: a late answer would land in the new form.
      const requests = [this.optionsRequestId, this.walletsRequest];
      this.resetToDefault(); // 🞇 Reset to default
      this.optionsRequestId = requests[0] + 1;
      this.walletsRequest = requests[1] + 1;
      const currencies = this.shop.currencies || [];
      this.currency =
        this.modern && currencies.includes(this.shop.currency)
          ? this.shop.currency
          : currencies[0];

      // Apply initialized amount and currency:
      this.currency = this.initialCurrency
        ? this.initialCurrency
        : this.currency;
      this.amount = this.initialAmount ? this.initialAmount : this.amount;

      if (this.initialVendor) {
        this.vendor_id = this.initialVendor.id;
        this.selected_vendor = this.initialVendor;
        this.picked_vendor = {
          id: this.initialVendor.id,
          name: this.initialVendor.name,
          icon: this.initialVendor.icon,
          enable: this.initialVendor.enable,
        };
      }

      if (this.payment) {
        this.vendor_id = this.payment.vendor_id;
        this.currency = this.payment.currency;
        this.amount = this.payment.amount;
        this.note = this.payment.note;

        this.selected_option = this.payment.option;

        this.accept_delete = false;
      }
    },

    addPayment() {
      if (this.modern && !this.canSubmitModern) return;
      this.busy = true;

      axios
        .post(window.API.POST_SHOP_VENDOR_PAYMENT_ADD(this.shop.id), {
          vendor_id: this.vendor_id,
          currency: this.currency,
          amount: this.amount,
          note: this.note,
          option: this.selected_option,
        })
        .then(({ data }) => {
          if (!data.error) {
            this.$emit("add", data.payment);
            this.$emit("update:account", data.account);
            this.$emit("close");

            NotificationService.showSuccessAlert(
              this.$t("vendor_payout_add.notifications.payout_success.title"),
              this.$t("vendor_payout_add.notifications.payout_success.message"),
            );
          } else {
            NotificationService.showErrorAlert(null, data.error_msg);
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })

        .finally(() => {
          this.busy = false;
        });
    },

    /** Older form only; the modern Refund & delete dialog is BVendorPayoutDelete. */
    remove() {
      this.busy_delete = true;

      return axios
        .delete(
          window.API.DELETE_SHOP_VENDOR_PAYMENT(this.shop.id, this.payment.id),
        )
        .then(({ data }) => {
          if (!data.error) {
            this.$emit("remove", data.id);
            this.close();
            NotificationService.showSuccessAlert(
              this.$t(
                "vendor_payout_add.notifications.reverse_fund_success.title",
              ),
              this.$t(
                "vendor_payout_add.notifications.reverse_fund_success.message",
              ),
            );
          } else {
            NotificationService.showErrorAlert(null, data.error_msg);
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })

        .finally(() => {
          this.busy_delete = false;
        });
    },
  },
};
</script>

<style lang="scss" scoped src="../wallet/payoutDialog.scss"></style>
<style lang="scss" scoped>
.b-vendor-payout-add {
  &__grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 300px;
    align-items: start;
    gap: 26px;
  }
  &__form {
    display: flex;
    flex-direction: column;
    gap: 18px;
    min-width: 0;
  }
  &__muted {
    color: var(--sd-modern-muted);
    font-weight: 400;
  }

  // ― Currency: one radio card per currency, with the vendor's wallet in it.
  &__currencies {
    display: grid;
    // Two cards a row: the wallet balance reads in full.
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 8px;
    margin-block-start: 4px;
  }
  &__currency {
    display: inline-flex;
    align-items: center;
    gap: 9px;
    min-height: 44px;
    padding: 6px 12px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 10px;
    background: rgb(var(--v-theme-surface));
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
    &[aria-checked="true"] {
      border-color: rgba(0, 97, 224, 0.55);
      background: rgba(0, 97, 224, 0.045);
    }
    &:focus-visible {
      outline: 2px solid rgb(var(--v-theme-primary));
      outline-offset: 1px;
    }
    &:disabled {
      cursor: default;
    }
  }
  &__currency-copy {
    flex: 1;
    min-width: 0;
    b {
      display: block;
      font-size: 13px;
      font-weight: 500;
      line-height: 18px;
    }
    small {
      display: block;
      overflow: hidden;
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 16px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  // ― Method: radio cards; the selected Stripe card shows the Stripe balance.
  &__methods {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  &__method {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 12px 14px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 14px;
    background: rgb(var(--v-theme-surface));
    cursor: pointer;
    &[aria-checked="true"] {
      border-color: rgba(0, 97, 224, 0.55);
      background: rgba(0, 97, 224, 0.035);
    }
    &:focus-visible {
      outline: 2px solid rgb(var(--v-theme-primary));
      outline-offset: 1px;
    }
  }
  &__radio {
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 18px;
    height: 18px;
    margin-block-start: 6px;
    border: 1.5px solid rgba(0, 0, 0, 0.38);
    border-radius: 50%;
    box-sizing: border-box;
    [aria-checked="true"] > & {
      border-color: rgb(var(--v-theme-primary));
      i {
        width: 9px;
        height: 9px;
        border-radius: 50%;
        background: rgb(var(--v-theme-primary));
      }
    }
  }
  &__method-copy {
    flex: 1;
    min-width: 0;
    > b {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      font-size: 13px;
      font-weight: 600;
      line-height: 19px;
    }
    > small {
      display: block;
      margin-block-start: 1px;
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 18px;
    }
  }
  &__live {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: var(--sd-modern-muted);
    font-weight: 400;
  }
  &__provider {
    display: block;
    margin-block-start: 10px;
    padding: 10px 12px;
    border-radius: 10px;
    background: var(--sd-modern-inset);
    cursor: default;
    > small {
      display: block;
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 17px;
    }
  }
  &__provider-head {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    margin-block-end: 8px;
    font-size: 12px;
    line-height: 18px;
    b {
      font-weight: 600;
    }
    > span {
      color: var(--sd-modern-muted);
    }
  }
  &__refresh {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 0;
    border: 0;
    background: transparent;
    color: rgb(var(--v-theme-primary));
    font: inherit;
    font-size: 12px;
    cursor: pointer;
  }
  &__provider-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
    > span {
      display: grid;
      min-width: 0;
    }
    strong {
      margin-block-start: 2px;
      font-size: 14px;
      font-weight: 600;
      line-height: 20px;
      font-variant-numeric: tabular-nums;
    }
    small:last-child {
      color: var(--sd-modern-muted);
      font-size: 11px;
      line-height: 15px;
    }
  }
  &__no-stripe {
    margin: 2px 2px 0;
  }
  &__disclosure {
    margin-block-start: 4px;
    > summary {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 44px;
      padding: 0 2px;
      font-size: 13px;
      font-weight: 500;
      line-height: 19px;
      list-style: none;
      cursor: pointer;
      &::-webkit-details-marker {
        display: none;
      }
      > span {
        flex: 1;
        min-width: 0;
      }
      > .v-icon {
        color: var(--sd-modern-muted);
      }
    }
    &[open] > summary > .v-icon:last-child {
      transform: rotate(180deg);
    }
  }
  &__bank-info {
    font-size: 13px;
    line-height: 20px;
  }

  // ― Amount and the Full balance shortcut beside it.
  &__amount-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: end;
    gap: 12px;
  }
  &__amount-field {
    min-width: 0;
  }
  &__full.v-btn {
    margin-block-end: 26px;
  }
  &__over {
    > .v-icon {
      color: #9a5b00 !important;
    }
  }
  &__confirm {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 40px;
    margin-block-start: 4px;
    font-size: 13px;
    line-height: 19px;
    cursor: pointer;
    :deep(.v-selection-control) {
      flex: none;
      margin-inline-start: -8px;
    }
  }

  // ― Summary
  &__summary {
    position: sticky;
    top: 0;
    padding: 16px 16px 14px;
    border-radius: 16px;
    background: #f5f5f5;
    dl {
      margin: 0;
      > div {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 12px;
        padding: 7px 0;
        font-size: 13px;
        line-height: 19px;
      }
    }
    dt {
      color: var(--sd-modern-muted);
    }
    dd {
      display: inline-flex;
      align-items: center;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 6px;
      margin: 0;
      font-weight: 500;
      text-align: end;
      font-variant-numeric: tabular-nums;
      min-width: 0;
      overflow-wrap: anywhere;
    }
    hr {
      height: 1px;
      margin: 8px 0 12px;
      border: 0;
      background: var(--sd-modern-border);
    }
    ol {
      display: flex;
      flex-direction: column;
      gap: 9px;
      margin: 0;
      padding: 0;
      list-style: none;
      li {
        display: flex;
        gap: 9px;
        font-size: 12px;
        line-height: 18px;
        > span:first-child {
          flex: none;
          width: 18px;
          height: 18px;
          box-sizing: border-box;
          border: 1px solid var(--sd-modern-border);
          border-radius: 50%;
          background: rgb(var(--v-theme-surface));
          font-size: 10px;
          font-weight: 600;
          line-height: 16px;
          text-align: center;
        }
        b {
          font-weight: 600;
        }
      }
    }
  }
  &__summary-title {
    margin: 0 0 6px;
    color: rgb(var(--v-theme-on-surface));
    font-weight: 500;
  }
  &__footnote {
    margin: 12px 0 0;
    color: var(--sd-modern-muted);
    font-size: 11px;
    line-height: 16px;
  }
}

@media (max-width: 959px) {
  .b-vendor-payout-add__grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .b-vendor-payout-add__summary {
    position: static;
  }
}
@media (max-width: 599px) {
  .b-vendor-payout-add__amount-row {
    grid-template-columns: minmax(0, 1fr);
  }
  .b-vendor-payout-add__full.v-btn {
    justify-self: start;
    margin-block-end: 0;
  }
  .b-vendor-payout-add__provider-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
