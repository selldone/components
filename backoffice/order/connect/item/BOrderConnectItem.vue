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
  <div
    :class="
      modern
        ? [
            'b-order-connect-item-modern',
            { 'b-order-connect-item-modern--open': open },
          ]
        : undefined
    "
  >
    <u-loading-progress
      v-if="busy_edit || busy_confirm || busy_sync || busy_refresh"
      :color="busy_refresh ? 'blue' : undefined"
    ></u-loading-progress>

    <!-- ━━━━━━━━━━━━━━━━━━━━━━ Modern provider row: lives inside BOrderConnectsList ━━━━━━━━━━━━━━━━━━━━━━ -->
    <template v-if="modern">
      <button
        type="button"
        class="b-order-connect-item-modern__row sd-modern-clickable-item"
        :aria-expanded="open ? 'true' : 'false'"
        :aria-controls="details_id"
        @click="open = !open"
      >
        <span class="d-sr-only">{{
          $t(
            open
              ? "order_connect_list.modern.hide_details"
              : "order_connect_list.modern.show_details",
            { name: connect.name },
          )
        }}</span>
        <span class="b-order-connect-item-modern__logo" aria-hidden="true">
          <img
            v-if="connect.icon"
            :src="getShopImagePath(connect.icon, 96)"
            alt=""
            class="no-inv"
          />
          <span v-else>{{ initial }}</span>
        </span>

        <span class="b-order-connect-item-modern__identity">
          <span class="b-order-connect-item-modern__name">{{
            connect.name
          }}</span>
          <span class="b-order-connect-item-modern__muted">
            <template v-if="mode_obj">{{ $t(mode_obj.title) }} · </template>
            <bdi v-if="external_id" dir="ltr">{{ external_id }}</bdi>
            <template v-else>{{
              $t("order_connect_list.modern.no_external_id")
            }}</template>
          </span>
        </span>

        <span class="b-order-connect-item-modern__stage">
          <span class="sd-modern-status sd-modern-status--plain">
            <span
              class="sd-modern-status__dot"
              :class="status_dot_class"
              aria-hidden="true"
            ></span>
            {{ status_label }}
          </span>
          <span
            class="b-order-connect-item-modern__meter"
            :class="{ 'b-order-connect-item-modern__meter--halted': halted }"
            aria-hidden="true"
          >
            <span
              v-for="step in track"
              :key="step.key"
              :class="'b-order-connect-item-modern__meter-step--' + step.kind"
            ></span>
          </span>
        </span>

        <span class="b-order-connect-item-modern__thumbs" aria-hidden="true">
          <span
            v-for="item in items.slice(0, 3)"
            :key="item.id"
            class="b-order-connect-item-modern__thumb"
          >
            <img
              :src="getProductImage(item.product_id)"
              alt=""
              class="no-inv"
            />
            <span
              class="b-order-connect-item-modern__badge"
              :class="{ 'b-order-connect-item-modern__badge--ok': item.check }"
              >{{ item.count }}</span
            >
          </span>
          <span
            v-if="items.length > 3"
            class="b-order-connect-item-modern__muted"
            >+{{ items.length - 3 }}</span
          >
        </span>

        <span class="b-order-connect-item-modern__amount">
          <u-price
            v-if="connectOrder.price"
            :amount="connectOrder.price"
            :currency="connectOrder.currency"
          ></u-price>
          <span v-else class="b-order-connect-item-modern__muted-strong">{{
            $t("order_connect_list.modern.not_priced")
          }}</span>
          <span class="b-order-connect-item-modern__muted">{{
            $t(
              "order_connect_list.modern.cost_items",
              { count: items_count },
              items_count,
            )
          }}</span>
        </span>

        <span class="b-order-connect-item-modern__chevron" aria-hidden="true">
          <b-order-processing-icon name="chevron" :size="16" />
        </span>
      </button>

      <v-expand-transition>
        <div
          v-if="open"
          :id="details_id"
          class="b-order-connect-item-modern__details-wrap"
        >
          <div class="b-order-connect-item-modern__details">
            <!-- ―――――――――――――――― Problem reported by the provider ―――――――――――――――― -->
            <!-- Severity by icon and accent bar on a neutral surface; the provider's words stay unchanged. -->
            <section
              v-if="problem_messages.length"
              class="b-order-connect-item-modern__problem"
              role="alert"
              :aria-labelledby="`${details_id}-problem`"
            >
              <span
                class="b-order-connect-item-modern__problem-icon"
                aria-hidden="true"
              >
                <b-order-processing-icon name="alert" :size="18" />
              </span>
              <div class="b-order-connect-item-modern__problem-head">
                <strong :id="`${details_id}-problem`">{{
                  $t("order_connect_list.modern.problem_title", {
                    name: connect.name,
                  })
                }}</strong>
                <span class="b-order-connect-item-modern__muted">{{
                  $t(
                    connectOrder.sync_at
                      ? "order_connect_list.modern.problem_impact"
                      : "order_connect_list.modern.problem_impact_unsent",
                    { name: connect.name },
                  )
                }}</span>
              </div>

              <div class="b-order-connect-item-modern__problem-message">
                <div class="b-order-connect-item-modern__problem-label">
                  <span class="sd-modern-eyebrow">{{
                    $t("order_connect_list.modern.problem_message", {
                      name: connect.name,
                    })
                  }}</span>
                  <v-tooltip
                    location="top"
                    content-class="sd-modern-tooltip text-start"
                    :open-on-focus="true"
                  >
                    <template #activator="{ props }">
                      <button
                        v-bind="props"
                        type="button"
                        class="b-order-connect-item-modern__copy"
                        :aria-label="
                          $t('order_connect_list.modern.copy_problem')
                        "
                        @click="copyToClipboard(problem_messages.join('\n'))"
                      >
                        <b-order-processing-icon name="copy" :size="13" />
                      </button>
                    </template>
                    {{ $t("order_connect_list.modern.copy_problem") }}
                  </v-tooltip>
                </div>
                <p
                  v-for="message in problem_messages"
                  :key="message"
                  dir="auto"
                >
                  {{ message }}
                </p>
              </div>

              <div class="b-order-connect-item-modern__problem-fix">
                <div class="b-order-connect-item-modern__problem-fix-text">
                  <span class="sd-modern-eyebrow">{{
                    $t("order_connect_list.modern.problem_fix_title")
                  }}</span>
                  <span>{{
                    $t(
                      `order_connect_list.modern.problem_fix.${problem_hint}`,
                      { name: connect.name },
                    )
                  }}</span>
                </div>
                <v-btn
                  v-if="problem_fix?.to"
                  :to="problem_fix.to"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="sd-modern-button sd-modern-button--primary b-order-connect-item-modern__problem-button"
                  color="primary"
                  variant="flat"
                >
                  <b-order-processing-icon
                    :name="problem_fix.glyph"
                    :size="16"
                    class="b-order-connect-item-modern__inline-icon"
                  />
                  {{ problem_fix.title }}
                  <b-order-processing-icon
                    name="external"
                    :size="13"
                    class="b-order-connect-item-modern__end-icon"
                  />
                </v-btn>
                <v-btn
                  v-else-if="problem_fix"
                  class="sd-modern-button sd-modern-button--primary b-order-connect-item-modern__problem-button"
                  color="primary"
                  variant="flat"
                  :loading="problem_fix.loading"
                  @click="problem_fix.click()"
                >
                  <b-order-processing-icon
                    :name="problem_fix.glyph"
                    :size="16"
                    class="b-order-connect-item-modern__inline-icon"
                  />
                  {{ problem_fix.title }}
                </v-btn>
              </div>
            </section>

            <!-- ―――――――――――――――― Canceled ―――――――――――――――― -->
            <div
              v-else-if="connectOrder.cancel_at"
              class="sd-modern-notice b-order-connect-item-modern__notice"
              role="status"
            >
              <b-order-processing-icon
                name="ban"
                :size="18"
                class="b-order-connect-item-modern__notice-icon"
              />
              <div class="sd-modern-notice__content">
                <strong>{{
                  $t("order_connect_list.modern.canceled_title", {
                    date: getLocalTimeString(connectOrder.cancel_at),
                  })
                }}</strong>
                <p v-if="connectOrder.error">“{{ connectOrder.error }}”</p>
                <p class="b-order-connect-item-modern__muted">
                  {{
                    $t("order_connect_list.modern.canceled_body", {
                      name: connect.name,
                    })
                  }}
                </p>
              </div>
            </div>

            <!-- ―――――――――――――――― Next step: the one action that is the merchant's ―――――――――――――――― -->
            <div
              v-else-if="next_action"
              class="b-order-connect-item-modern__next"
            >
              <span
                class="b-order-connect-item-modern__next-icon"
                aria-hidden="true"
              >
                <b-order-processing-icon :name="next_glyph" :size="18" />
              </span>
              <div class="b-order-connect-item-modern__next-text">
                <strong>{{
                  $t(
                    status_code === "awaiting_sync"
                      ? "order_connect_list.modern.next_sync_title"
                      : "order_connect_list.modern.next_confirm_title",
                    { name: connect.name },
                  )
                }}</strong>
                <span class="b-order-connect-item-modern__muted">
                  <template v-if="status_code === 'awaiting_sync'">{{
                    $t(
                      has_confirm
                        ? "order_connect_list.modern.next_sync_body"
                        : "order_connect_list.modern.next_sync_body_direct",
                      { name: connect.name },
                    )
                  }}</template>
                  <i18n-t
                    v-else-if="connectOrder.price"
                    keypath="order_connect_list.modern.next_confirm_body"
                    tag="span"
                  >
                    <template #name>{{ connect.name }}</template>
                    <template #amount
                      ><u-price
                        :amount="connectOrder.price"
                        :currency="connectOrder.currency"
                      ></u-price
                    ></template>
                  </i18n-t>
                  <template v-else>{{
                    $t("order_connect_list.modern.next_confirm_body_unpriced", {
                      name: connect.name,
                    })
                  }}</template>
                </span>
              </div>
              <v-btn
                class="sd-modern-button sd-modern-button--primary b-order-connect-item-modern__next-button"
                color="primary"
                variant="flat"
                :loading="busy_sync || busy_confirm"
                @click="next_action.click()"
              >
                <b-order-processing-icon
                  :name="next_glyph"
                  :size="16"
                  class="b-order-connect-item-modern__inline-icon"
                />
                {{
                  status_code === "awaiting_sync"
                    ? $t("order_connect_list.modern.send_to", {
                        name: connect.name,
                      })
                    : $t("order_connect_list.confirm_action")
                }}
              </v-btn>
            </div>

            <!-- ―――――――――――――――― Stages ―――――――――――――――― -->
            <ol
              class="b-order-connect-item-modern__steps"
              :aria-label="$t('order_connect_list.modern.steps_label')"
            >
              <li
                v-for="step in steps"
                :key="step.key"
                class="b-order-connect-item-modern__step"
                :class="'b-order-connect-item-modern__step--' + step.kind"
                :aria-current="
                  step.kind === 'now' || step.kind === 'halt'
                    ? 'step'
                    : undefined
                "
              >
                <span
                  class="b-order-connect-item-modern__step-mark"
                  aria-hidden="true"
                >
                  <b-order-processing-icon
                    v-if="step.kind === 'done'"
                    name="check"
                    :size="12"
                  />
                </span>
                <span class="b-order-connect-item-modern__step-text">
                  <span class="b-order-connect-item-modern__step-name">{{
                    $t(`order_connect_list.modern.steps.${step.key}`)
                  }}</span>
                  <span
                    v-if="step.at"
                    class="b-order-connect-item-modern__step-date"
                    >{{ getLocalTimeString(step.at) }}</span
                  >
                </span>
              </li>
            </ol>

            <!-- ―――――――――――――――― Items · Provider costs · Shipping ―――――――――――――――― -->
            <div class="b-order-connect-item-modern__grid">
              <section class="b-order-connect-item-modern__col">
                <h4
                  class="sd-modern-eyebrow b-order-connect-item-modern__col-title"
                >
                  <b-order-processing-icon name="box" :size="14" />{{
                    $t("order_connect_list.modern.items")
                  }}
                </h4>
                <div
                  v-for="item in items"
                  :key="item.id"
                  class="b-order-connect-item-modern__item"
                >
                  <span
                    class="b-order-connect-item-modern__thumb b-order-connect-item-modern__thumb--lg"
                    aria-hidden="true"
                  >
                    <img
                      :src="getProductImage(item.product_id)"
                      alt=""
                      class="no-inv"
                    />
                  </span>
                  <span class="b-order-connect-item-modern__value">
                    <span class="b-order-connect-item-modern__strong">{{
                      item.product?.title
                    }}</span>
                    <span class="b-order-connect-item-modern__muted">
                      × {{ item.count }} ·
                      {{
                        $t(
                          item.check
                            ? "order_connect_list.modern.available"
                            : "order_connect_list.modern.unavailable",
                        )
                      }}
                    </span>
                  </span>
                  <!-- The line above already says available / unavailable; the glyph only repeats it. -->
                  <b-order-processing-icon
                    :name="item.check ? 'check' : 'ban'"
                    :size="16"
                    class="b-order-connect-item-modern__item-state"
                    :class="item.check ? 'text-success' : 'text-error'"
                  />
                </div>
              </section>

              <section class="b-order-connect-item-modern__col">
                <h4
                  class="sd-modern-eyebrow b-order-connect-item-modern__col-title"
                >
                  <b-order-processing-icon name="receipt" :size="14" />{{
                    $t("order_connect_list.modern.costs")
                  }}
                </h4>
                <template v-if="connectOrder.price">
                  <div class="b-order-connect-item-modern__value">
                    <u-price
                      class="b-order-connect-item-modern__total"
                      :amount="connectOrder.price"
                      :currency="connectOrder.currency"
                    ></u-price>
                    <span class="b-order-connect-item-modern__muted">{{
                      $t(
                        status_code === "awaiting_confirmation"
                          ? "order_connect_list.modern.charges_on_confirm"
                          : "order_connect_list.modern.charges_you",
                        { name: connect.name },
                      )
                    }}</span>
                  </div>
                  <dl
                    v-if="!costs_open && cost_lines.length"
                    class="b-order-connect-item-modern__costs"
                  >
                    <div v-for="line in cost_lines" :key="line.key">
                      <dt>{{ line.label }}</dt>
                      <dd>
                        <u-price
                          :amount="line.amount"
                          :currency="connectOrder.currency"
                        ></u-price>
                      </dd>
                    </div>
                  </dl>
                  <div
                    v-if="retail_total"
                    class="b-order-connect-item-modern__value"
                  >
                    <u-price
                      class="b-order-connect-item-modern__strong"
                      :amount="retail_total"
                      :currency="
                        connectOrder.retail_costs?.currency ||
                        connectOrder.currency
                      "
                    ></u-price>
                    <span class="b-order-connect-item-modern__muted">{{
                      $t("order_connect_list.modern.retail_hint", {
                        name: connect.name,
                      })
                    }}</span>
                  </div>
                  <div
                    v-if="costs_open"
                    class="b-order-connect-item-modern__cost-details"
                  >
                    <template
                      v-for="group in cost_detail_groups"
                      :key="group.key"
                    >
                      <span class="sd-modern-eyebrow">{{
                        $t(`order_connect_list.modern.${group.key}`, {
                          name: connect.name,
                        })
                      }}</span>
                      <dl class="b-order-connect-item-modern__costs">
                        <div v-for="row in group.rows" :key="row.key">
                          <dt>{{ row.label }}</dt>
                          <dd>
                            <u-price
                              v-if="row.amount !== null"
                              :amount="row.amount"
                              :currency="group.currency"
                            ></u-price>
                            <template v-else>{{ row.value }}</template>
                          </dd>
                        </div>
                      </dl>
                    </template>
                  </div>
                  <v-btn
                    v-if="cost_detail_groups.length"
                    class="sd-modern-button sd-modern-button--compact sd-modern-button--inline b-order-connect-item-modern__inline"
                    color="primary"
                    variant="text"
                    :aria-expanded="costs_open ? 'true' : 'false'"
                    @click="costs_open = !costs_open"
                  >
                    <b-order-processing-icon
                      name="receipt"
                      :size="14"
                      class="b-order-connect-item-modern__inline-icon"
                    />
                    {{
                      $t(
                        costs_open
                          ? "order_connect_list.modern.costs_hide"
                          : "order_connect_list.modern.costs_show",
                      )
                    }}
                  </v-btn>
                </template>
                <div v-else class="b-order-connect-item-modern__value">
                  <span class="b-order-connect-item-modern__muted-strong">{{
                    $t("order_connect_list.modern.no_costs")
                  }}</span>
                  <span class="b-order-connect-item-modern__muted">{{
                    $t(
                      connectOrder.sync_at
                        ? "order_connect_list.modern.no_costs_hint_sent"
                        : "order_connect_list.modern.no_costs_hint",
                      { name: connect.name },
                    )
                  }}</span>
                </div>
              </section>

              <section class="b-order-connect-item-modern__col">
                <h4
                  class="sd-modern-eyebrow b-order-connect-item-modern__col-title"
                >
                  <b-order-processing-icon name="truck" :size="14" />{{
                    $t("order_connect_list.modern.shipping")
                  }}
                </h4>
                <div class="b-order-connect-item-modern__value">
                  <span class="b-order-connect-item-modern__strong">{{
                    has_cancel
                      ? $t("order_connect_list.modern.provider_ships", {
                          name: connect.name,
                        })
                      : $t("order_connect_list.modern.ships_to")
                  }}</span>
                  <span
                    v-if="receiver.name || receiver.address"
                    class="b-order-connect-item-modern__muted"
                  >
                    <bdi>{{ receiver.name }}</bdi><template
                      v-if="receiver.name && receiver.address"
                    >
                      · </template
                    ><bdi>{{ receiver.address }}</bdi>
                  </span>
                  <span v-else class="b-order-connect-item-modern__muted">{{
                    $t("order_connect_list.modern.no_address")
                  }}</span>
                </div>
                <v-btn
                  v-if="!closed"
                  class="sd-modern-button sd-modern-button--compact sd-modern-button--inline b-order-connect-item-modern__inline"
                  color="primary"
                  variant="text"
                  @click="$emit('show-edit-address', (b) => (busy_edit = b))"
                >
                  <b-order-processing-icon
                    name="pin"
                    :size="14"
                    class="b-order-connect-item-modern__inline-icon"
                  />
                  {{ $t("order_connect_list.change_address") }}
                </v-btn>

                <!-- Providers merge their tracking into the order's delivery info. -->
                <template v-if="tracking_codes.length || tracking_urls.length">
                  <span
                    v-for="code in tracking_codes"
                    :key="code"
                    class="b-order-connect-item-modern__value"
                  >
                    <span class="b-order-connect-item-modern__code">
                      <bdi
                        class="b-order-connect-item-modern__strong"
                        dir="ltr"
                        >{{ code }}</bdi
                      >
                      <v-tooltip
                        location="top"
                        content-class="sd-modern-tooltip text-start"
                        :open-on-focus="true"
                      >
                        <template #activator="{ props }">
                          <button
                            v-bind="props"
                            type="button"
                            class="b-order-connect-item-modern__copy"
                            :aria-label="
                              $t('order_connect_list.modern.copy_tracking')
                            "
                            @click="copyToClipboard(code)"
                          >
                            <b-order-processing-icon name="copy" :size="13" />
                          </button>
                        </template>
                        {{ $t("order_connect_list.modern.copy_tracking") }}
                      </v-tooltip>
                    </span>
                    <span class="b-order-connect-item-modern__muted">{{
                      $t("order_connect_list.modern.tracking")
                    }}</span>
                  </span>
                  <span
                    v-if="tracking_urls.length"
                    class="b-order-connect-item-modern__links"
                  >
                    <v-tooltip
                      v-for="(url, i) in tracking_urls"
                      :key="url"
                      location="top"
                      content-class="sd-modern-tooltip text-start"
                      :open-on-focus="true"
                    >
                      <template #activator="{ props }">
                        <a
                          v-bind="props"
                          :href="url"
                          target="_blank"
                          rel="noopener noreferrer"
                          class="sd-modern-button sd-modern-button--inline b-order-connect-item-modern__link"
                        >
                          {{ $t("order_connect_list.modern.track")
                          }}<template v-if="tracking_urls.length > 1">
                            {{ i + 1 }}</template
                          >
                          <b-order-processing-icon name="external" :size="13" />
                        </a>
                      </template>
                      {{ $t("order_connect_list.modern.track_tooltip") }}
                    </v-tooltip>
                  </span>
                </template>
                <div
                  v-else-if="!connectOrder.cancel_at"
                  class="b-order-connect-item-modern__value"
                >
                  <span class="b-order-connect-item-modern__muted-strong">{{
                    $t("order_connect_list.modern.no_tracking")
                  }}</span>
                  <span class="b-order-connect-item-modern__muted">{{
                    $t("order_connect_list.modern.no_tracking_hint", {
                      name: connect.name,
                    })
                  }}</span>
                </div>
              </section>
            </div>

            <!-- ―――――――――――――――― Actions ―――――――――――――――― -->
            <div class="b-order-connect-item-modern__actions">
              <v-tooltip
                location="top"
                content-class="sd-modern-tooltip text-start"
                :open-on-focus="true"
              >
                <template #activator="{ props }">
                  <v-btn
                    v-bind="props"
                    class="sd-modern-button b-order-connect-item-modern__action"
                    color="primary"
                    variant="text"
                    :loading="busy_refresh"
                    @click="refreshNow()"
                  >
                    <span
                      class="b-order-connect-item-modern__action-media"
                      aria-hidden="true"
                    >
                      <b-order-processing-icon name="refresh" :size="15" />
                    </span>
                    {{ $t("order_connect_list.modern.refresh") }}
                  </v-btn>
                </template>
                {{
                  $t("order_connect_list.modern.refresh_tooltip", {
                    name: connect.name,
                  })
                }}
              </v-tooltip>
              <v-tooltip
                location="top"
                content-class="sd-modern-tooltip text-start"
                :open-on-focus="true"
              >
                <template #activator="{ props }">
                  <v-btn
                    v-bind="props"
                    :to="{
                      name: 'BPageShopChannelConnect',
                      params: { shop_id: shop.id },
                    }"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="sd-modern-button b-order-connect-item-modern__action"
                    color="primary"
                    variant="text"
                  >
                    <span
                      class="b-order-connect-item-modern__action-media"
                      aria-hidden="true"
                    >
                      <img
                        v-if="connect.icon"
                        :src="getShopImagePath(connect.icon, 64)"
                        alt=""
                        class="no-inv"
                      />
                      <span v-else>{{ initial }}</span>
                    </span>
                    {{ $t("order_connect_list.modern.open_connect") }}
                    <b-order-processing-icon
                      name="external"
                      :size="13"
                      class="b-order-connect-item-modern__end-icon"
                    />
                  </v-btn>
                </template>
                {{
                  $t("order_connect_list.modern.open_connect_tooltip", {
                    name: connect.name,
                  })
                }}
              </v-tooltip>
              <u-smart-menu
                :items="modern_menu_items"
                :title="$t('order_connect_list.menu_title')"
                icon="more_vert"
                modern
              ></u-smart-menu>
            </div>
          </div>
        </div>
      </v-expand-transition>

      <!-- ―――――――――――――――― Confirm / cancel with the provider ―――――――――――――――― -->
      <v-dialog
        v-model="dialog_open"
        max-width="440"
        width="calc(100% - 32px)"
        :aria-labelledby="`${details_id}-dialog-title`"
      >
        <v-card class="b-order-connect-dialog text-start">
          <div class="b-order-connect-dialog__body">
            <div class="b-order-connect-dialog__head">
              <span
                class="b-order-connect-item-modern__logo b-order-connect-item-modern__logo--sm"
                aria-hidden="true"
              >
                <img
                  v-if="connect.icon"
                  :src="getShopImagePath(connect.icon, 96)"
                  alt=""
                  class="no-inv"
                />
                <span v-else>{{ initial }}</span>
              </span>
              <div class="b-order-connect-dialog__heading">
                <span class="sd-modern-eyebrow">{{
                  $t(`order_connect_list.modern.${dialog_kind}_eyebrow`, {
                    name: connect.name,
                  })
                }}</span>
                <h3
                  :id="`${details_id}-dialog-title`"
                  class="b-order-connect-dialog__title"
                >
                  {{
                    $t(`order_connect_list.modern.${dialog_kind}_title`, {
                      name: connect.name,
                    })
                  }}
                </h3>
              </div>
            </div>
            <dl
              v-if="dialog_kind === 'confirm'"
              class="b-order-connect-dialog__facts"
            >
              <div v-if="connectOrder.price">
                <dt>
                  {{
                    $t("order_connect_list.modern.charges_you", {
                      name: connect.name,
                    })
                  }}
                </dt>
                <dd>
                  <u-price
                    :amount="connectOrder.price"
                    :currency="connectOrder.currency"
                  ></u-price>
                </dd>
              </div>
              <div>
                <dt>{{ $t("order_connect_list.modern.items") }}</dt>
                <dd>
                  {{
                    $t(
                      "order_connect_list.modern.items_count",
                      { count: items_count },
                      items_count,
                    )
                  }}
                </dd>
              </div>
              <div v-if="receiver.name || receiver.address">
                <dt>{{ $t("order_connect_list.modern.ships_to") }}</dt>
                <dd>
                  <bdi>{{ receiver.name || receiver.address }}</bdi>
                </dd>
              </div>
            </dl>
            <p class="b-order-connect-dialog__text">
              {{
                $t(`order_connect_list.modern.${dialog_kind}_body`, {
                  name: connect.name,
                })
              }}
            </p>
          </div>
          <div class="b-order-connect-dialog__actions">
            <v-btn
              class="sd-modern-button"
              variant="text"
              @click="dialog_open = false"
            >
              {{
                $t(
                  dialog_kind === "cancel"
                    ? "order_connect_list.modern.keep_order"
                    : "order_connect_list.modern.not_now",
                )
              }}
            </v-btn>
            <v-btn
              class="sd-modern-button"
              :class="
                dialog_kind === 'cancel'
                  ? 'sd-modern-button--danger'
                  : 'sd-modern-button--primary'
              "
              :color="dialog_kind === 'cancel' ? 'error' : 'primary'"
              variant="flat"
              @click="acceptDialog()"
            >
              <b-order-processing-icon
                :name="dialog_kind === 'cancel' ? 'ban' : 'basket'"
                :size="16"
                class="b-order-connect-item-modern__inline-icon"
              />
              {{
                $t(
                  dialog_kind === "cancel"
                    ? "order_connect_list.cancel"
                    : "order_connect_list.confirm_action",
                )
              }}
            </v-btn>
          </div>
        </v-card>
      </v-dialog>
    </template>

    <!-- ━━━━━━━━━━━━━━━━━━━━━━ Legacy card ━━━━━━━━━━━━━━━━━━━━━━ -->
    <template v-else>
      <div class="text-start my-2">
        <b>{{ $t(mode_obj.title) }}</b> > <b>{{ connect.name }}</b>
      </div>

      <v-row>
        <v-col cols="12" md="6" class="d-flex align-center">
          <u-avatar-folder
            is-green
            elevated
            :size="64"
            class="me-2"
            :src="getShopImagePath(connect.icon, 128)"
          >
          </u-avatar-folder>

          <v-menu
            v-if="connectOrder.price"
            content-class="rounded-lg"
            location="bottom"
            max-width="680"
            open-on-hover
          >
            <template v-slot:activator="{ props }">
              <span v-bind="props">
                <u-price
                  :amount="connectOrder.price"
                  :currency="connectOrder.currency"
                  class="mx-2"
                ></u-price>
                <v-icon color="#111" size="small">info</v-icon>
              </span>
            </template>
            <v-sheet color="#111" dark>
              <v-container class="text-start small text-no-wrap">
                <v-row>
                  <!-- Service costs -->
                  <v-col v-if="connectOrder.service_costs" cols="12" sm="6">
                    <b class="d-block mb-2">{{
                      $t("order_connect_list.service_costs")
                    }}</b>
                    <u-text-value-dashed
                      v-for="k in Object.keys(connectOrder.service_costs)"
                      :key="k"
                    >
                      <template v-slot:label>{{ getName(k) }}</template>
                      {{ connectOrder.service_costs[k] }}
                    </u-text-value-dashed>
                  </v-col>

                  <!-- Retail costs -->
                  <v-col v-if="connectOrder.retail_costs" cols="12" sm="6">
                    <b class="d-block mb-2">{{
                      $t("order_connect_list.retail_costs")
                    }}</b>
                    <u-text-value-dashed
                      v-for="k in Object.keys(connectOrder.retail_costs)"
                      :key="k"
                    >
                      <template v-slot:label>{{ getName(k) }}</template>
                      {{ connectOrder.retail_costs[k] }}
                    </u-text-value-dashed>
                  </v-col>

                  <div
                    v-if="
                      !connectOrder.service_costs && !connectOrder.retail_costs
                    "
                    class="text-center py-3"
                  >
                    {{ $t("order_connect_list.costs_unavailable") }}
                  </div>
                </v-row>
              </v-container>
            </v-sheet>
          </v-menu>

          <!-- Items -->

          <div class="d-flex my-2">
            <v-badge
              v-for="item in items"
              :key="item.id"
              :color="item.check ? 'green' : 'red'"
              class="m-2"
            >
              <template v-slot:badge>{{ item.count }}</template>
              <v-avatar class="border">
                <v-img :src="getProductImage(item.product_id)" />
              </v-avatar>
            </v-badge>
          </div>

          <v-spacer></v-spacer>
          <u-smart-menu
            :items="menu_items"
            :title="$t('order_connect_list.menu_title')"
          ></u-smart-menu>
        </v-col>
        <v-col cols="12" md="6">
          <s-order-delivery-status-stepper
            :color="connectOrder.cancel_at ? '#F44336' : '#673AB7'"
            :dark-color="connectOrder.cancel_at ? '#D32F2F' : '#512DA8'"
            :state="state"
            :states="states"
            class="flex-grow-1"
            show-caption
          ></s-order-delivery-status-stepper>
        </v-col>
      </v-row>

      <!-- Error -->
      <div
        v-if="connectOrder.error"
        class="py-2 text-red text-subtitle-2 font-weight-bold"
      >
        <v-icon class="me-1" color=" red">report</v-icon>
        {{ connectOrder.error }}
      </div>
      <div
        v-if="error_msg"
        class="py-2 text-red text-subtitle-2 font-weight-bold"
      >
        <v-icon class="me-1" color=" red">report</v-icon>
        {{ error_msg }}
      </div>
    </template>
  </div>
</template>

<script lang="ts">
import SOrderDeliveryStatusStepper from "../../../../storefront/order/shipping/stepper/SOrderDeliveryStatusStepper.vue";
import UTextValueDashed from "../../../../ui/text/value-dashed/UTextValueDashed.vue";
import USmartMenu from "../../../../ui/smart/menu/USmartMenu.vue";
import { Connect } from "@selldone/core-js";
import UAvatarFolder from "@selldone/components-vue/ui/avatar/folder/UAvatarFolder.vue";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";

import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import BOrderProcessingIcon from "@selldone/components-vue/backoffice/order/icon/BOrderProcessingIcon.vue";
import {
  connectOrderNeedsAttention,
  connectOrderProblem,
  connectOrderStatus,
} from "../ConnectOrderStatus.ts";

export default {
  name: "BOrderConnectItem",
  mixins: [DateMixin],

  components: {
    BOrderProcessingIcon,
    UAvatarFolder,
    USmartMenu,
    UTextValueDashed,
    SOrderDeliveryStatusStepper,
  },
  emits: ["show-edit-address"],
  props: {
    shop: {
      require: true,
      type: Object,
    },
    basket: {
      require: true,
      type: Object,
    },
    connectOrder: {
      require: true,
      type: Object,
    },
    modern: {
      type: Boolean,
      default: false,
    },
    // Modern row: start with the details open (one provider, or a reported problem).
    initiallyOpen: {
      type: Boolean,
      default: false,
    },
  },

  data: function () {
    return {
      busy_sync: false,
      busy_confirm: false,
      busy_edit: false,
      busy_refresh: false,

      error_msg: null,

      open: this.initiallyOpen,
      costs_open: false,
      // Modern confirm / cancel dialog; the kind stays while the dialog closes.
      dialog_open: false,
      dialog_kind: "confirm",
    };
  },

  computed: {
    connect_orders() {
      return this.basket.connect_orders;
    },

    states() {
      const out = {};
      const stage = (code, icon, at, doneKey, pendingKey) => ({
        code,
        icon,
        name: at
          ? this.$t(`order_connect_list.stages.${doneKey}`, {
              time: this.getFromNowString(at),
            })
          : this.$t(`order_connect_list.stages.${pendingKey}`),
      });

      if (!this.connectOrder.cancel_at || this.connectOrder.created_at)
        out.created_at = stage(
          "created_at",
          "add_circle_outline",
          this.connectOrder.created_at,
          "created",
          "create",
        );

      if (!this.connectOrder.cancel_at || this.connectOrder.sync_at)
        out.sync_at = stage(
          "sync_at",
          "published_with_changes",
          this.connectOrder.sync_at,
          "synced",
          "sync",
        );

      if (
        this.has_confirm &&
        (!this.connectOrder.cancel_at || this.connectOrder.confirm_at)
      )
        out.confirm_at = stage(
          "confirm_at",
          "add_shopping_cart",
          this.connectOrder.confirm_at,
          "confirmed",
          "confirm",
        );

      // Fulfill:
      if (!this.connectOrder.cancel_at || this.connectOrder.fulfill_at)
        out.fulfill_at = stage(
          "fulfill_at",
          "local_shipping",
          this.connectOrder.fulfill_at,
          "fulfilled",
          "fulfill",
        );

      if (this.connectOrder.cancel_at)
        out.cancel_at = stage(
          "cancel_at",
          "cancel",
          this.connectOrder.cancel_at,
          "canceled",
          "canceled",
        );

      return out;
    },

    connect() {
      return this.connectOrder.connect;
    },
    connect_mode() {
      return this.connect.mode;
    },
    mode_obj() {
      return Connect.Modes[this.connect_mode];
    },
    has_cancel() {
      return [
        Connect.Modes.Dropshipping.code,
        Connect.Modes.Marketplace.code,
        Connect.Modes.Other.code,
      ].includes(this.connect_mode);
    },

    items() {
      return this.basket.items.filter(
        (item) => item.product.connect_id === this.connectOrder.connect_id,
      );
    },

    state() {
      return this.connectOrder.cancel_at
        ? "cancel_at"
        : this.connectOrder.fulfill_at
          ? "fulfill_at"
          : this.connectOrder.confirm_at
            ? "confirm_at"
            : this.connectOrder.sync_at
              ? "sync_at"
              : "created_at";
    },

    has_confirm() {
      return this.connect.confirm;
    },

    // Modern status label: where the provider order stands right now.
    status_code() {
      return connectOrderStatus(this.connectOrder);
    },
    needs_attention() {
      return connectOrderNeedsAttention(this.connectOrder);
    },
    status_label() {
      return this.$t(
        `order_connect_list.status.${this.needs_attention ? "attention" : this.status_code}`,
      );
    },
    status_dot_class() {
      if (this.needs_attention || this.status_code === "canceled")
        return "sd-modern-status__dot--error";
      if (this.status_code === "fulfilled")
        return "sd-modern-status__dot--success";
      return "sd-modern-status__dot--warning";
    },

    // ―――――――――――――――― Modern row ――――――――――――――――
    details_id() {
      return `connect-order-${this.connectOrder.id}-details`;
    },
    initial() {
      return (this.connect.name || "?").trim().charAt(0).toUpperCase();
    },
    external_id() {
      return this.connectOrder.meta?.external_order_id || null;
    },
    items_count() {
      return this.items.reduce((sum, item) => sum + (item.count || 0), 0);
    },
    closed() {
      return !!(this.connectOrder.fulfill_at || this.connectOrder.cancel_at);
    },
    halted() {
      return !!this.connectOrder.cancel_at || this.needs_attention;
    },
    // The provider's stored error plus the last action's error, each once.
    problem_messages() {
      return [
        ...new Set(
          [
            this.needs_attention ? this.connectOrder.error : null,
            this.error_msg,
          ]
            .filter(Boolean)
            .map((message) => String(message).trim())
            .filter(Boolean),
        ),
      ];
    },
    problem_kind() {
      return connectOrderProblem(this.problem_messages.join(" "));
    },
    // problem_fix.* copy key; a generic problem before sending points at the connection.
    problem_hint() {
      return this.problem_kind === "other" && !this.connectOrder.sync_at
        ? "other_unsent"
        : this.problem_kind;
    },
    // The single fix the notice offers; Refresh status stays in the actions row.
    problem_fix() {
      if (this.problem_kind === "connection")
        return {
          title: this.$t("order_connect_list.modern.reconnect", {
            name: this.connect.name,
          }),
          glyph: "link",
          to: {
            name: "BPageShopChannelConnect",
            params: { shop_id: this.shop.id },
          },
        };
      if (this.closed) return null;
      if (this.problem_kind === "address")
        return {
          title: this.$t("order_connect_list.change_address"),
          glyph: "pin",
          loading: this.busy_edit,
          click: () =>
            this.$emit("show-edit-address", (b) => (this.busy_edit = b)),
        };
      if (this.problem_kind === "missing" || !this.connectOrder.sync_at)
        return {
          title: this.$t("order_connect_list.modern.send_again"),
          glyph: "send",
          loading: this.busy_sync,
          click: () => this.syncNow(),
        };
      return null;
    },
    next_glyph() {
      return this.status_code === "awaiting_sync" ? "send" : "basket";
    },
    // Created → Sent → (Confirmed) → Shipped: done = ink, current = primary, stopped = error.
    track() {
      const order = this.connectOrder;
      const list = [
        { key: "created", at: order.created_at },
        { key: "sent", at: order.sync_at },
        ...(this.has_confirm
          ? [{ key: "confirmed", at: order.confirm_at }]
          : []),
        { key: "shipped", at: order.fulfill_at },
      ];
      const reached = list.reduce(
        (count, step, i) => (step.at ? i + 1 : count),
        1,
      );
      return list.map((step, i) => ({
        ...step,
        kind:
          i < reached
            ? "done"
            : i === reached
              ? this.halted
                ? "halt"
                : "now"
              : "next",
      }));
    },
    // The stepper of a canceled order keeps what happened, then the cancel.
    steps() {
      if (!this.connectOrder.cancel_at) return this.track;
      return [
        ...this.track.filter((step) => step.kind === "done"),
        { key: "canceled", at: this.connectOrder.cancel_at, kind: "halt" },
      ];
    },
    // Non-zero provider charges, without the total and currency fields.
    cost_lines() {
      return Object.entries(this.connectOrder.service_costs || {})
        .filter(
          ([key, value]) =>
            !["currency", "total"].includes(key) && Number(value),
        )
        .map(([key, value]) => ({
          key,
          label: this.costLabel(key),
          amount: Number(value),
        }));
    },
    retail_total() {
      return Number(this.connectOrder.retail_costs?.total) || 0;
    },
    cost_detail_groups() {
      return this.cost_groups.map((group) => ({
        key: group.key,
        currency:
          this.connectOrder[group.key]?.currency || this.connectOrder.currency,
        rows: group.rows
          .filter((row) => row.key !== "currency")
          .map((row) => ({
            ...row,
            amount:
              row.value !== null &&
              row.value !== "" &&
              Number.isFinite(Number(row.value))
                ? Number(row.value)
                : null,
          })),
      }));
    },
    receiver() {
      return this.basket.receiver_info || {};
    },
    // Providers merge tracking into the order's delivery info as comma lists.
    tracking_codes() {
      return this.splitList(this.basket.delivery_info?.tracking_code);
    },
    tracking_urls() {
      return this.splitList(this.basket.delivery_info?.tracking_url);
    },
    // The manual steps; Refresh status is a visible action in the modern row.
    modern_menu_items() {
      const order = this.connectOrder;
      const name = this.connect.name;
      const closedReason = order.cancel_at
        ? this.$t("order_connect_list.modern.reason_canceled")
        : order.fulfill_at
          ? this.$t("order_connect_list.modern.reason_shipped")
          : null;
      return [
        {
          title: this.$t("order_connect_list.modern.menu_send", { name }),
          subtitle:
            closedReason || this.$t("order_connect_list.modern.menu_send_hint"),
          icon: "cloud_upload",
          click: () => this.syncNow(),
          disabled: !!closedReason,
        },
        {
          title: this.$t("order_connect_list.confirm"),
          subtitle: order.cancel_at
            ? this.$t("order_connect_list.modern.reason_canceled")
            : order.confirm_at
              ? this.$t("order_connect_list.modern.reason_confirmed")
              : this.$t("order_connect_list.modern.menu_confirm_hint", {
                  name,
                }),
          icon: "add_shopping_cart",
          click: () => this.confirmNowAsk(),
          disabled: !!(order.confirm_at || order.cancel_at),
        },
        {
          title: this.$t("order_connect_list.change_address"),
          subtitle: closedReason,
          icon: "edit_location",
          click: () =>
            this.$emit("show-edit-address", (b) => (this.busy_edit = b)),
          disabled: !!closedReason,
        },
        ...(this.has_cancel
          ? [
              {
                title: this.$t("order_connect_list.cancel"),
                subtitle: order.cancel_at
                  ? this.$t("order_connect_list.modern.reason_canceled")
                  : this.$t("order_connect_list.modern.menu_cancel_hint", {
                      name,
                    }),
                icon: "production_quantity_limits",
                click: () => this.cancelNowAsk(),
                disabled: !!order.cancel_at,
              },
            ]
          : []),
      ];
    },

    // The one step the merchant can take now; everything else stays in the menu.
    next_action() {
      if (this.connectOrder.cancel_at || this.connectOrder.fulfill_at)
        return null;
      if (!this.connectOrder.sync_at)
        return {
          title: "order_connect_list.sync",
          icon: "cloud_sync",
          click: () => this.syncNow(),
        };
      if (this.has_confirm && !this.connectOrder.confirm_at)
        return {
          title: "order_connect_list.confirm_action",
          icon: "add_shopping_cart",
          click: () => this.confirmNowAsk(),
        };
      return null;
    },

    menu_items() {
      const closed =
        this.connectOrder.fulfill_at || this.connectOrder.cancel_at;
      return [
        {
          title: this.$t("order_connect_list.change_address"),
          icon: "edit_location",
          click: () =>
            this.$emit("show-edit-address", (b) => (this.busy_edit = b)),
          disabled: closed,
        },
        {
          title: this.$t("order_connect_list.sync"),
          icon: "cloud_sync",
          click: () => this.syncNow(),
          disabled: closed,
        },
        {
          title: this.$t("order_connect_list.confirm"),
          icon: "add_shopping_cart",
          click: () => this.confirmNowAsk(),
          disabled: this.connectOrder.confirm_at || this.connectOrder.cancel_at,
        },
        {
          title: this.$t("order_connect_list.refresh"),
          icon: "sync",
          click: () => this.refreshNow(),
        },
        ...(this.has_cancel
          ? [
              {
                title: this.$t("order_connect_list.cancel"),
                icon: "production_quantity_limits",
                click: () => this.cancelNowAsk(),
                disabled: this.connectOrder.cancel_at,
              },
            ]
          : []),
      ];
    },

    cost_groups() {
      return ["service_costs", "retail_costs"]
        .filter((key) => Object.keys(this.connectOrder[key] || {}).length)
        .map((key) => ({
          key,
          rows: Object.entries(this.connectOrder[key]).map(([k, value]) => ({
            key: k,
            label: this.costLabel(k),
            value,
          })),
        }));
    },
  },
  methods: {
    splitList(value) {
      const list = Array.isArray(value)
        ? value
        : typeof value === "string"
          ? value.split(/\s*,\s*/)
          : [];
      return [
        ...new Set(list.map((entry) => String(entry).trim()).filter(Boolean)),
      ];
    },
    // Known provider cost fields read in the dashboard language; others keep their raw name.
    costLabel(key) {
      const path = `order_connect_list.modern.cost_keys.${key}`;
      return this.$te(path) ? this.$t(path) : this.getName(key);
    },
    acceptDialog() {
      this.dialog_open = false;
      if (this.dialog_kind === "cancel") this.cancelNow();
      else this.confirmNow();
    },

    syncNow() {
      this.busy_sync = true;
      axios
        .post(
          window.API.POST_SHOP_CONNECT_BASKET_SYNC(
            this.shop.id,
            this.connectOrder.id,
          ),
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
            this.error_msg = data.error_msg;
          } else {
            this.error_msg = null;
            NotificationService.showSuccessAlert(
              null,
              this.$t("Order successfully synced with the destination."),
            );
            Object.assign(this.connectOrder, data.connect_order);
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_sync = false;
        });
    },

    refreshNow() {
      this.busy_refresh = true;
      axios
        .post(
          window.API.POST_SHOP_CONNECT_BASKET_REFRESH(
            this.shop.id,
            this.connectOrder.id,
          ),
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
            this.error_msg = data.error_msg;
          } else {
            this.error_msg = null;
            NotificationService.showSuccessAlert(
              null,
              this.$t("Order successfully updated."),
            );
            Object.assign(this.connectOrder, data.connect_order);
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_refresh = false;
        });
    },

    confirmNowAsk() {
      if (this.modern) {
        this.dialog_kind = "confirm";
        this.dialog_open = true;
        return;
      }
      NotificationService.openConfirmationAlert(
        "Confirm order",
        `Are you sure to confirm this order? ${this.connect.name} will charge you.`,
        "Yes, Confirm now",
        () => {
          this.confirmNow();
        },
      );
    },

    confirmNow() {
      this.busy_confirm = true;
      axios
        .post(
          window.API.POST_SHOP_CONNECT_BASKET_CONFIRM(
            this.shop.id,
            this.connectOrder.id,
          ),
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
            this.error_msg = data.error_msg;
          } else {
            this.error_msg = null;
            NotificationService.showSuccessAlert(
              null,
              this.$t("Order successfully confirmed."),
            );
            Object.assign(this.connectOrder, data.connect_order);
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_confirm = false;
        });
    },

    cancelNowAsk() {
      if (this.modern) {
        this.dialog_kind = "cancel";
        this.dialog_open = true;
        return;
      }
      NotificationService.openDangerAlert(
        "Cancel order",
        `Are you sure to cancel this order? <br><ul><li>Some providers support this feature to cancel orders on Selldone.</li><li>If you see error please go to your account on their services and cancel this order there.</li></ul>`,
        "Yes, Cancel now",
        () => {
          this.cancelNow();
        },
      );
    },

    cancelNow() {
      this.busy_confirm = true;
      axios
        .post(
          window.API.POST_SHOP_CONNECT_BASKET_CANCEL(
            this.shop.id,
            this.connectOrder.id,
          ),
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
            this.error_msg = data.error_msg;
          } else {
            this.error_msg = null;
            NotificationService.showSuccessAlert(
              null,
              this.$t("Order successfully canceled."),
            );
            Object.assign(this.connectOrder, data.connect_order);
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_confirm = false;
        });
    },
  },
};
</script>

<style lang="scss" scoped>
// Modern provider row + details inside the Connect OS card: the same system as the Vendors row.
.b-order-connect-item-modern {
  container: order-connect-item / inline-size;
  position: relative;
  font-size: 13px;
  line-height: 1.5;

  &__row {
    display: grid;
    grid-template-columns:
      44px minmax(0, 1.25fr) minmax(0, 1.1fr) minmax(64px, auto)
      minmax(140px, auto) auto;
    align-items: center;
    gap: 16px;
    width: 100%;
    padding: 14px 12px;
    border: 0;
    border-radius: 12px;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
  }
  &--open &__row {
    background: var(--sd-modern-inset);
  }

  &__logo {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    overflow: hidden;
    border: 1px solid var(--sd-modern-border);
    border-radius: 12px;
    background: rgb(var(--v-theme-surface));
    font-size: 17px;
    font-weight: 600;

    img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
    &--sm {
      flex: none;
      width: 40px;
      height: 40px;
      border-radius: 11px;
    }
  }
  &__identity,
  &__stage,
  &__amount,
  &__value {
    display: grid;
    gap: 1px;
    min-width: 0;
  }
  &__stage {
    gap: 6px;
  }
  &__amount {
    justify-items: end;
    font-weight: 500;
    white-space: nowrap;
  }
  &__name {
    overflow: hidden;
    font-size: 15px;
    font-weight: 600;
    line-height: 22px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__muted {
    color: var(--sd-modern-muted);
    font-size: 12px;
    font-weight: 400;
    line-height: 18px;
  }
  &__muted-strong {
    color: var(--sd-modern-muted);
  }
  &__strong {
    font-weight: 500;
    overflow-wrap: anywhere;
  }
  &__total {
    font-size: 15px;
    font-weight: 600;
    line-height: 22px;
  }

  // Quiet segments: done = ink, current = primary (error when stopped), next = rule.
  &__meter {
    display: flex;
    gap: 3px;
    max-width: 150px;

    > span {
      flex: 1 1 0;
      height: 4px;
      border-radius: 2px;
      background: rgba(var(--v-theme-on-surface), 0.12);
    }
  }
  &__meter-step--done {
    background: rgb(var(--v-theme-on-surface)) !important;
  }
  &__meter-step--now {
    background: rgb(var(--v-theme-primary)) !important;
  }
  &__meter-step--halt {
    background: rgb(var(--v-theme-error)) !important;
  }
  // Stopped: reached stages fade to gray so the red stop stands out.
  &__meter--halted &__meter-step--done {
    background: rgba(var(--v-theme-on-surface), 0.4) !important;
  }

  &__thumbs {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  &__thumb {
    position: relative;
    flex: none;
    width: 30px;
    height: 30px;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      border: 1px solid var(--sd-modern-border);
      border-radius: 50%;
      background: rgb(var(--v-theme-surface));
    }
    &--lg {
      width: 32px;
      height: 32px;
    }
  }
  // 16px pill including its 2px ring; the count is centered in the 12px inside.
  &__badge {
    position: absolute;
    top: -5px;
    inset-inline-end: -7px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    min-width: 16px;
    height: 16px;
    padding: 0 4px;
    border: 2px solid rgb(var(--v-theme-surface));
    border-radius: 9px;
    background: rgb(var(--v-theme-error));
    color: #fff;
    font-size: 9px;
    font-weight: 600;
    line-height: 1;
    letter-spacing: 0;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;

    &--ok {
      background: rgb(var(--v-theme-success));
    }
  }

  &__chevron {
    display: inline-grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 9px;
    transition: transform 0.15s;
  }
  &--open &__chevron {
    transform: rotate(180deg);
  }

  // Height-animated wrapper stays free of spacing; the inner block carries it.
  &__details-wrap {
    display: flow-root;
  }
  &__details {
    display: grid;
    gap: 18px;
    padding: 6px 12px 22px 72px;
  }

  &__notice {
    align-items: flex-start;
    flex-wrap: wrap;
    gap: 10px 16px;
    padding: 12px 14px;

    strong {
      font-weight: 600;
    }
    p {
      margin: 0;
    }
    .sd-modern-notice__content {
      flex: 1 1 280px;
      min-width: 0;
    }
  }
  &__notice-icon {
    margin-block-start: 1px;
    color: rgb(var(--v-theme-error));
  }
  // Provider problem: neutral surface, red accent bar and icon; message, fix and one action.
  &__problem {
    position: relative;
    display: grid;
    grid-template-columns: 36px minmax(0, 1fr);
    gap: 12px 14px;
    padding-block: 16px;
    padding-inline: 19px 16px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 12px;
    background: rgb(var(--v-theme-surface));
    overflow: hidden;

    &::before {
      content: "";
      position: absolute;
      inset-block: 0;
      inset-inline-start: 0;
      width: 3px;
      background: rgb(var(--v-theme-error));
    }
  }
  &__problem-icon {
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: 10px;
    background: var(--sd-modern-inset);
    color: rgb(var(--v-theme-error));
  }
  &__problem-message,
  &__problem-fix {
    grid-column: 2;
    min-width: 0;
  }
  &__problem-head {
    display: grid;
    gap: 2px;
    padding-block-start: 1px;

    strong {
      font-size: 15px;
      font-weight: 600;
    }
  }
  &__problem-message {
    display: grid;
    gap: 4px;
    padding: 8px 12px 10px;
    border-radius: 10px;
    background: var(--sd-modern-inset);

    p {
      margin: 0;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 13px;
      line-height: 1.55;
      white-space: pre-line;
      overflow-wrap: anywhere;
    }
  }
  &__problem-label {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-height: 24px;
  }
  &__problem-fix {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px 16px;
  }
  &__problem-fix-text {
    display: grid;
    flex: 1 1 260px;
    gap: 2px;
    min-width: 0;
  }
  &__problem-button {
    flex: none;
  }

  // The one step that is the merchant's, with its consequence before the click.
  &__next {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px 16px;
    padding: 14px 16px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 12px;
    background: rgb(var(--v-theme-surface));
  }
  &__next-icon {
    display: grid;
    place-items: center;
    flex: none;
    width: 36px;
    height: 36px;
    border-radius: 10px;
    background: var(--sd-modern-inset);
  }
  &__next-text {
    display: grid;
    flex: 1 1 260px;
    gap: 2px;
    min-width: 0;

    strong {
      font-weight: 600;
    }
  }

  // Stage list: horizontal with captions and recorded dates; vertical on narrow cards.
  &__steps {
    display: flex;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  &__step {
    position: relative;
    flex: 1 1 0;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    text-align: center;

    &::before,
    &::after {
      content: "";
      position: absolute;
      top: 11px;
      height: 1px;
      width: calc(50% - 11px);
      background: rgba(var(--v-theme-on-surface), 0.16);
    }
    &::before {
      inset-inline-start: 0;
    }
    &::after {
      inset-inline-end: 0;
    }
    &:first-child::before,
    &:last-child::after {
      display: none;
    }
    &--done::after,
    &--done::before,
    &--now::before,
    &--halt::before {
      background: rgb(var(--v-theme-on-surface));
    }
  }
  &__step-mark {
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    box-sizing: border-box;
    border: 1.5px solid rgba(var(--v-theme-on-surface), 0.28);
    border-radius: 50%;
    background: rgb(var(--v-theme-surface));
  }
  &__step--done &__step-mark {
    border: 0;
    background: rgb(var(--v-theme-on-surface));
    color: rgb(var(--v-theme-surface));
  }
  &__step--now &__step-mark {
    border: 6px solid rgb(var(--v-theme-primary));
  }
  &__step--halt &__step-mark {
    border: 6px solid rgb(var(--v-theme-error));
  }
  &__step-text {
    display: grid;
  }
  &__step-name {
    font-size: 12px;
    line-height: 17px;
  }
  &__step--next &__step-name {
    color: var(--sd-modern-muted);
  }
  &__step--now &__step-name,
  &__step--halt &__step-name {
    font-weight: 600;
  }
  &__step-date {
    color: var(--sd-modern-muted);
    font-size: 11px;
    line-height: 15px;
  }

  // Items · Provider costs · Shipping: unboxed columns with straight dividers.
  &__grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    margin-inline: -18px;
  }
  &__col {
    display: grid;
    align-content: start;
    gap: 8px;
    min-width: 0;
    padding-inline: 18px;

    & + & {
      border-inline-start: 1px solid var(--sd-modern-border);
    }
  }
  &__col-title {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 0 0 2px;
  }
  &__item {
    display: flex;
    align-items: center;
    gap: 10px;

    .b-order-connect-item-modern__value {
      flex: 1 1 auto;
    }
  }
  &__item-state {
    flex: none;
  }
  &__costs {
    display: grid;
    gap: 2px;
    margin: 0;

    > div {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 18px;
    }
    dd {
      margin: 0;
      color: rgb(var(--v-theme-on-surface));
      font-variant-numeric: tabular-nums;
    }
  }
  &__cost-details {
    display: grid;
    gap: 8px;
    padding: 10px 12px;
    border-radius: 10px;
    background: var(--sd-modern-inset);

    .sd-modern-eyebrow + .b-order-connect-item-modern__costs {
      margin-block-start: -4px;
    }
  }
  &__inline-icon {
    margin-inline-end: 6px;
  }
  &__end-icon {
    margin-inline-start: 6px;
  }
  &__code {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    letter-spacing: 0.3px;
  }
  &__copy {
    display: inline-grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border-radius: 6px;
    color: var(--sd-modern-muted);

    &:hover,
    &:focus-visible {
      background: var(--sd-modern-inset);
      color: rgb(var(--v-theme-on-surface));
    }
  }
  &__links {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 10px;
  }
  &__link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-height: 32px;
    color: rgb(var(--v-theme-primary));
    font-size: 12px;
    font-weight: 500;
    text-decoration: none;
  }
  &__inline {
    justify-self: start;
    margin-inline-start: -10px;
  }

  // Quiet text actions of one height, each led by what it acts on.
  &__actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 4px 8px;
  }
  // Height comes from sd-modern-button, so the actions always match.
  &__action.v-btn {
    min-width: 0;
    padding-inline: 8px 10px;
    border-radius: 9px;
    font-size: 13px;
    font-weight: 500;
    letter-spacing: 0;
    text-transform: none;
  }
  &__action-media {
    display: inline-grid;
    place-items: center;
    flex: none;
    width: 24px;
    height: 24px;
    margin-inline-end: 8px;
    overflow: hidden;
    border: 1px solid var(--sd-modern-border);
    border-radius: 7px;
    background: rgb(var(--v-theme-surface));
    color: rgb(var(--v-theme-on-surface));
    font-size: 11px;
    font-weight: 600;

    img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
  }

  // Keep semantic colors readable inside the Smart invert content window.
  // The content window is inverted as a whole: invert semantic marks back to their real color.
  .smart-invert & {
    &__badge,
    &__meter-step--now,
    &__meter-step--halt,
    &__problem::before,
    &__problem-icon svg,
    &__link {
      filter: invert(1);
    }
    &__step--now .b-order-connect-item-modern__step-mark,
    &__step--halt .b-order-connect-item-modern__step-mark {
      filter: invert(1);
      background: transparent;
    }
  }

  // ―――――――――――――――― Narrow cards ――――――――――――――――
  @container order-connect-item (max-width: 760px) {
    &__row {
      grid-template-columns: 40px minmax(0, 1fr) auto;
      gap: 10px 12px;
    }
    &__logo {
      width: 40px;
      height: 40px;
    }
    &__stage,
    &__thumbs,
    &__amount {
      grid-column: 1 / -1;
    }
    &__thumbs {
      grid-row: 3;
    }
    &__amount {
      grid-row: 3;
      justify-self: end;
    }
    &__chevron {
      grid-row: 1;
      grid-column: 3;
    }
    &__details {
      padding: 6px 4px 18px;
    }
    &__problem-message,
    &__problem-fix {
      grid-column: 1 / -1;
    }
    &__problem-button {
      flex: 1 1 100%;
    }
    &__next-button {
      flex: 1 1 100%;
    }
    &__steps {
      flex-direction: column;
      gap: 10px;
    }
    &__step {
      flex-direction: row;
      text-align: start;

      &::before,
      &::after {
        display: none;
      }
    }
    &__grid {
      grid-template-columns: minmax(0, 1fr);
      margin-inline: 0;
    }
    &__col {
      padding: 14px 0 0;

      & + & {
        border-inline-start: 0;
        border-block-start: 1px solid var(--sd-modern-border);
      }
    }
    &__actions {
      justify-content: flex-start;
    }
  }

  @media (pointer: coarse) {
    &__chevron {
      width: 44px;
      height: 44px;
    }
  }
}

// Confirm / cancel with the provider: amount, consequence and reversibility before the click.
.b-order-connect-dialog {
  // The dialog renders in the overlay layer, outside the card that defines these tokens.
  --sd-modern-border: rgba(var(--v-theme-on-surface), 0.09);
  --sd-modern-muted: rgba(var(--v-theme-on-surface), 0.66);
  --sd-modern-inset: rgba(var(--v-theme-on-surface), 0.04);

  &.v-card {
    border-radius: 16px;
    font-size: var(--sd-modern-font-body, 14px);
    line-height: 1.5;
  }
  &__body {
    display: grid;
    gap: 14px;
    padding: 22px 22px 0;
  }
  &__head {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  &__heading {
    display: grid;
    min-width: 0;
  }
  &__title {
    margin: 0;
    font-size: 17px;
    font-weight: 600;
    line-height: 24px;
  }
  &__facts {
    display: grid;
    gap: 6px;
    margin: 0;
    padding: 12px 14px;
    border-radius: 12px;
    background: var(--sd-modern-inset);

    > div {
      display: flex;
      justify-content: space-between;
      gap: 16px;
    }
    dt {
      color: var(--sd-modern-muted);
    }
    dd {
      margin: 0;
      font-weight: 500;
      text-align: end;
    }
  }
  &__text {
    margin: 0;
  }
  &__actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
    padding: 18px 22px 22px;
  }
}
</style>
