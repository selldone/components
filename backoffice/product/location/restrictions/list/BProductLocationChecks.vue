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
  A closed help link below the card. It opens to show sellers where Selldone checks the buyer's location against this product's rules.
  Digital orders have no delivery address: checkout checks the billing address and Stripe adds the card's ZIP
  code. Keep the steps in sync with the checkout and Stripe location checks in the backend.
-->
<template>
  <details class="b-product-location-checks text-start" @toggle="onToggle">
    <summary class="b-product-location-checks__toggle b-product-location-checks__toggle--help">
      <b-product-location-icon :size="17" name="info" />
      {{ $t("product_location_restrictions.checks.title") }}
      <b-product-location-icon :size="15" name="down" />
    </summary>
    <template v-if="open">
      <p class="b-product-location-checks__subtitle">
        {{ $t(`product_location_restrictions.checks.${kind}.${card === "maybe" ? "intro_shared" : "intro"}`) }}
      </p>

      <div class="b-product-location-checks__panel">
        <!-- ━━━ The buyer's way through the order, with what is checked at each step ━━━ -->
        <ol class="b-product-location-checks__flow">
          <li v-for="(step, index) in steps" :key="step.icon">
            <span class="b-product-location-checks__rail">
              <span
                :class="step.state && `b-product-location-checks__tile--${step.state}`"
                class="b-product-location-checks__tile"
              >
                <b-product-location-icon :name="step.icon" :size="21" />
              </span>
              <i
                v-if="index < steps.length - 1"
                :class="{ 'b-product-location-checks__link--idle': steps[index + 1].state === 'off' }"
                :style="{ animationDelay: `${index * 0.6}s` }"
                aria-hidden="true"
                class="b-product-location-checks__link"
              />
            </span>
            <div class="b-product-location-checks__step">
              <div>
                <strong>{{ step.title }}</strong>
                <span>{{ step.text }}</span>
              </div>
              <span v-if="step.tag" class="sd-modern-status sd-modern-status--plain">
                <i
                  :class="{ 'sd-modern-status__dot--success': !step.idle }"
                  aria-hidden="true"
                  class="sd-modern-status__dot"
                />
                {{ $t(`product_location_restrictions.checks.tags.${step.tag}`) }}
              </span>
            </div>
          </li>
        </ol>

        <!-- ━━━ What Stripe does while the money is only held ━━━ -->
        <div v-if="card === 'on'" class="b-product-location-checks__more">
          <p class="sd-modern-eyebrow">{{ $t("product_location_restrictions.checks.hold.title") }}</p>
          <div class="b-product-location-checks__hold">
            <div class="b-product-location-checks__box">
              <b-product-location-icon :size="19" name="hold" />
              <div>
                <strong>{{ $t("product_location_restrictions.checks.hold.amount") }}</strong>
                <span>{{ $t("product_location_restrictions.checks.hold.amount_text") }}</span>
              </div>
            </div>
            <svg aria-hidden="true" class="b-product-location-checks__arrow">
              <path d="M1 6h25M22 2l5 4-5 4" />
              <path d="M6 1v18M2 16l4 5 4-5" />
            </svg>
            <div class="b-product-location-checks__box">
              <b-product-location-icon :size="19" name="scan" />
              <div>
                <strong>{{ $t("product_location_restrictions.checks.hold.zip") }}</strong>
                <span>{{ $t("product_location_restrictions.checks.hold.zip_text") }}</span>
              </div>
            </div>
            <!-- The narrow layout stacks both results, so a plain arrow replaces the fork there. -->
            <svg aria-hidden="true" class="b-product-location-checks__arrow b-product-location-checks__arrow--stacked">
              <path d="M1 6h25M22 2l5 4-5 4" />
              <path d="M6 1v18M2 16l4 5 4-5" />
            </svg>
            <svg aria-hidden="true" class="b-product-location-checks__fork" viewBox="0 0 44 176">
              <path d="M1 88h17M18 88V50a8 8 0 0 1 8-8h14M36 38l5 4-5 4" />
              <path d="M18 88v38a8 8 0 0 0 8 8h14M36 130l5 4-5 4" />
            </svg>
            <div class="b-product-location-checks__outcomes">
              <div class="b-product-location-checks__outcome">
                <b-product-location-icon class="b-product-location-checks__mark--ok" name="check" />
                <div>
                  <strong>{{ $t("product_location_restrictions.checks.hold.ok") }}</strong>
                  <span>{{ $t(`product_location_restrictions.checks.${kind}.ok_text`) }}</span>
                </div>
              </div>
              <div class="b-product-location-checks__outcome">
                <b-product-location-icon class="b-product-location-checks__mark--bad" name="block" />
                <div>
                  <strong>{{ $t("product_location_restrictions.checks.hold.bad") }}</strong>
                  <span>{{ $t("product_location_restrictions.checks.hold.bad_text") }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- ━━━ What is not checked, or the way to add the card check ━━━ -->
        <div v-else-if="note" class="b-product-location-checks__more b-product-location-checks__note">
          <div>
            <b-product-location-icon :name="note.icon" />
            <p>
              <strong>{{ note.title }}</strong>
              <span>{{ note.text }}</span>
            </p>
          </div>
          <v-btn
            v-if="card === 'off'"
            :to="{ name: 'BPageShopFinanceGateways' }"
            class="sd-modern-button sd-modern-button--form"
            variant="outlined"
            >{{ $t("product_location_restrictions.checks.connect.button") }}</v-btn
          >
        </div>
      </div>

      <!-- ━━━ The shop's own payment methods ━━━ -->
      <div v-if="digital && methods?.length" class="b-product-location-checks__methods">
        <div class="b-product-location-checks__methods-head">
          <p id="b-product-location-checks-methods" class="sd-modern-eyebrow">
            {{ $t("product_location_restrictions.checks.methods.title") }}
          </p>
          <v-btn
            :to="{ name: 'BPageShopFinanceGateways' }"
            class="sd-modern-button sd-modern-button--small sd-modern-button--inline b-product-location-checks__manage"
            color="primary"
            variant="text"
          >
            {{ $t("product_location_restrictions.checks.methods.manage") }}
            <template #append><b-product-location-icon :size="15" name="arrow" /></template>
          </v-btn>
        </div>
        <ul aria-labelledby="b-product-location-checks-methods">
          <li v-for="method in all_methods ? methods : methods.slice(0, 4)" :key="method.name">
            <v-avatar rounded="lg" size="28">
              <v-img v-if="method.icon" :src="getShopImagePath(method.icon)" alt="" />
              <span v-else aria-hidden="true">{{ method.name.charAt(0) }}</span>
            </v-avatar>
            <strong><bdi>{{ method.name }}</bdi></strong>
            <span class="sd-modern-status sd-modern-status--plain">
              <i
                :class="{ 'sd-modern-status__dot--success': method.stripe }"
                aria-hidden="true"
                class="sd-modern-status__dot"
              />
              {{ $t(`product_location_restrictions.checks.methods.${method.stripe ? "zip" : "billing"}`) }}
            </span>
          </li>
        </ul>
        <!-- One hidden row would not be worth a click. -->
        <button
          v-if="methods.length > 5"
          :aria-expanded="all_methods"
          class="b-product-location-checks__toggle"
          type="button"
          @click="all_methods = !all_methods"
        >
          <b-product-location-icon :size="17" name="down" />
          {{ $t(`global.actions.${all_methods ? "collapse" : "show_all"}`) }}
          <span v-if="!all_methods">· {{ $n(methods.length) }}</span>
        </button>
      </div>

      <details v-if="card === 'on' || card === 'maybe'" class="b-product-location-checks__details">
        <summary class="b-product-location-checks__toggle">
          <b-product-location-icon :size="17" name="down" />
          {{ $t("product_location_restrictions.checks.details.title") }}
        </summary>
        <dl>
          <template v-for="row in details" :key="row">
            <dt>{{ $t(`product_location_restrictions.checks.details.${row}`) }}</dt>
            <dd>{{ $t(`product_location_restrictions.checks.details.${row}_text`) }}</dd>
          </template>
        </dl>
      </details>
    </template>
  </details>
</template>

<script lang="ts">
import type { PropType } from "vue";
import BProductLocationIcon from "./BProductLocationIcon.vue";

type ShopGateway = {
  enable: boolean;
  gateway?: { name: string; code: string; icon?: string | null; enable: boolean; cod: boolean; cash: boolean };
};

export default {
  name: "BProductLocationChecks",
  components: { BProductLocationIcon },
  props: {
    /** What the product is: file, virtual, physical or service (subscriptions included). */
    kind: { type: String as PropType<"file" | "virtual" | "physical" | "service">, required: true },
    /** The shop's payment methods, or null when this viewer (a vendor, limited staff) must not see them. */
    gateways: { type: Array as PropType<ShopGateway[] | null>, default: null },
  },
  data: () => ({
    open: false,
    all_methods: false,
    details: ["us", "bank", "abroad", "usd", "refused"],
  }),
  computed: {
    digital() {
      return this.kind === "file" || this.kind === "virtual";
    },
    // One row per payment service; its currencies share the same check. Cash methods never pay for digital orders.
    methods() {
      if (!this.gateways) return null;
      const methods = new Map();
      for (const { enable, gateway } of this.gateways) {
        if (!enable || !gateway?.enable || gateway.cod || gateway.cash || methods.has(gateway.name)) continue;
        methods.set(gateway.name, {
          name: gateway.name,
          icon: gateway.icon,
          stripe: gateway.code.startsWith("stripe_"),
        });
      }
      return [...methods.values()].sort((a, b) => Number(b.stripe) - Number(a.stripe));
    },
    // Whether the card's ZIP is checked: on, off (no Stripe), maybe (payment methods not visible) or null (never).
    card() {
      if (!this.digital) return null;
      if (!this.methods) return "maybe";
      return this.methods.some((method) => method.stripe) ? "on" : "off";
    },
    steps() {
      const t = (key) => this.$t(`product_location_restrictions.checks.${key}`);
      const { kind, card } = this;
      const steps = [
        { icon: "page", title: t("page.title"), text: t("page.text"), tag: "always" },
        {
          icon: kind === "physical" ? "home" : "receipt",
          title: t("checkout.title"),
          text: t(`checkout.${this.digital ? "billing" : kind}`),
          tag: "always",
        },
      ];
      if (card) {
        steps.push({
          icon: "card",
          title: t("payment.title"),
          text: t(card === "off" ? "payment.text_off" : "payment.text"),
          tag: card === "on" ? "stripe" : card === "off" ? "needs_stripe" : "if_stripe",
          state: card === "off" ? "off" : "card",
          idle: card !== "on",
        });
      }
      steps.push({
        icon: { file: "download", virtual: "check", physical: "truck", service: "user" }[kind],
        title: t(`${kind}.last`),
        text: t(`${kind}.last_text`),
      });
      return steps;
    },
    note() {
      const key = this.card === "off" ? "connect" : this.digital ? null : this.kind;
      if (!key) return null;
      return {
        icon: key === "service" ? "info" : "card",
        title: this.$t(`product_location_restrictions.checks.${key}.${key === "connect" ? "title" : "note"}`),
        text: this.$t(`product_location_restrictions.checks.${key}.${key === "connect" ? "text" : "note_text"}`),
      };
    },
  },
  methods: {
    onToggle({ target }) {
      this.open = target.open;
      if (!this.open) return;
      // The guide opens at the end of the page, usually below the fold.
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      this.$nextTick(() => this.$el.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "nearest" }));
    },
  },
};
</script>

<style lang="scss" scoped>
.b-product-location-checks {
  --checks-accent: rgb(var(--v-theme-primary));
  --checks-accent-soft: color-mix(in srgb, rgb(var(--v-theme-primary)) 7%, rgb(var(--v-theme-surface)));
  --checks-idle: color-mix(in srgb, rgb(var(--v-theme-on-surface)) 36%, rgb(var(--v-theme-surface)));
  --checks-line: rgba(var(--v-theme-on-surface), 0.16);
  container: location-checks / inline-size;
  margin-block-start: 8px;
  padding-inline: 24px; // Starts on the text column of the card above.
  scroll-margin-block: 96px 24px;

  @media (max-width: 599px) {
    padding-inline: 19px;
  }

  strong {
    display: block;
    font-size: 13px;
    font-weight: 600;
    line-height: 20px;
  }

  .sd-modern-eyebrow {
    font-size: 11px;
    font-weight: 400;
    line-height: 16px;
    letter-spacing: 0.65px;
  }

  .sd-modern-status {
    gap: 6px;
    font-size: 12px;
    line-height: 18px;
  }

  .sd-modern-status__dot:not(.sd-modern-status__dot--success) {
    background: var(--checks-idle);
  }

  &__subtitle {
    margin: 2px 0 0;
    color: var(--sd-modern-muted);
    font-size: 13px;
    line-height: 20px;
    text-wrap: pretty;
  }

  &__panel {
    margin-block-start: 14px;
    padding: 20px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 14px;
  }

  // ━━━ Steps ━━━
  &__flow {
    display: grid;
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
    margin: 0;
    padding: 0;
    list-style: none;

    > li {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
  }

  &__rail {
    display: flex;
    align-items: center;
    margin-block-end: 12px;
  }

  &__tile {
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    border: 1px solid var(--checks-line);
    border-radius: 13px;
    background: rgb(var(--v-theme-surface));

    &--card {
      color: var(--checks-accent);
      border-color: var(--checks-accent);
      background: var(--checks-accent-soft);
    }

    &--off {
      color: var(--sd-modern-muted);
      border: 1.5px dashed var(--checks-idle);
    }
  }

  &__link {
    --link: var(--checks-accent);
    flex: 1;
    display: flex;
    align-items: center;
    margin-inline: 8px;
    transform-origin: left;
    animation: location-check-across 0.6s ease-out both;

    &::before {
      content: "";
      flex: 1;
      border-block-start: 2px solid var(--link);
    }

    &::after {
      content: "";
      border: 4.5px solid transparent;
      border-inline: 7px solid var(--link);
      border-inline-end-width: 0;
    }

    &--idle {
      --link: var(--checks-idle);

      &::before {
        border-block-start-style: dashed;
      }
    }
  }

  &__step {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;

    > div {
      flex: 1;
      padding-inline-end: 18px;
    }

    strong {
      font-size: 14px;
    }

    > div > span {
      display: block;
      margin-block-start: 2px;
      color: var(--sd-modern-muted);
      font-size: 13px;
      line-height: 20px;
      text-wrap: pretty;
    }
  }

  &__flow > li:last-child &__step > div {
    padding-inline-end: 0;
  }

  // ━━━ Held payment ━━━
  &__more {
    margin-block-start: 18px;
    padding-block-start: 16px;
    border-block-start: 1px solid var(--sd-modern-border);
  }

  &__hold {
    display: flex;
    margin-block-start: 12px;
  }

  &__box,
  &__outcome {
    display: flex;
    border: 1px solid var(--checks-line);
    border-radius: 12px;
    background: rgb(var(--v-theme-surface));

    strong {
      line-height: 19px;
    }

    span {
      display: block;
      color: var(--sd-modern-muted);
      font-size: 12.5px;
      line-height: 18px;
      text-wrap: pretty;
    }
  }

  &__box {
    flex: none;
    flex-direction: column;
    align-self: center;
    gap: 8px;
    width: 172px;
    padding: 12px 14px;

    > svg {
      color: var(--checks-accent);
    }
  }

  &__outcomes {
    flex: 1;
    display: grid;
    align-content: center;
    gap: 8px;
    min-width: 0;
  }

  &__outcome {
    align-items: center;
    gap: 12px;
    min-height: 84px;
    padding: 10px 14px;
  }

  &__mark--ok {
    color: rgb(var(--v-theme-success));
  }

  &__mark--bad {
    color: rgb(var(--v-theme-error));
  }

  &__arrow,
  &__fork {
    flex: none;
    align-self: center;
    width: 30px;
    height: 12px;
    margin-inline: 5px;
    fill: none;
    stroke: var(--checks-accent);
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  &__fork {
    width: 44px;
    height: 176px;
  }

  // Each arrow holds both directions: across, then down for the narrow layout.
  &__arrow path:last-child,
  &__arrow--stacked {
    display: none;
  }

  // ━━━ Note ━━━
  &__note {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px 20px;

    > div {
      flex: 1 1 300px;
      display: flex;
      gap: 12px;

      > svg {
        color: var(--sd-modern-muted);
      }
    }

    p {
      margin: 0;
      font-size: 13px;
      line-height: 20px;
      text-wrap: pretty;
    }

    p > span {
      color: var(--sd-modern-muted);
    }

    > .v-btn {
      border-color: var(--checks-line);
      background: rgb(var(--v-theme-surface));
    }
  }

  // ━━━ Payment methods ━━━
  &__methods {
    margin-block-start: 22px;

    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      display: flex;
      align-items: center;
      gap: 12px;
      min-height: 65px;
      padding-block: 6px;
      border-block-end: 1px solid var(--sd-modern-border);
    }

    li > strong {
      flex: 1;
      font-size: 14px;
      font-weight: 500;
    }

    .v-avatar {
      flex: none;
      background: var(--sd-modern-inset);
      font-size: 13px;
      font-weight: 700;
    }
  }

  &__methods-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  // The label lines up with the column edge; only its hover surface reaches past it.
  &__methods-head &__manage {
    gap: 0;
    margin-inline-end: -10px;
    color: var(--checks-accent) !important; // Over the legacy .text-primary blue.
    font-size: 13px;

    :deep(.v-btn__append) {
      margin-inline: 6px 0;
    }

    @media (min-width: 600px) and (pointer: fine) {
      min-height: 32px;
      height: 32px;
    }
  }

  // Opens the rest of the payment methods, and what the card check covers.
  &__toggle {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-height: 44px;
    color: var(--sd-modern-muted);
    font-size: 13px;
    line-height: 20px;
    cursor: pointer;
    list-style: none;

    &::-webkit-details-marker {
      display: none;
    }

    &:hover {
      color: rgb(var(--v-theme-on-surface));
    }

    &:focus-visible {
      outline: 2px solid rgb(var(--v-theme-primary));
      outline-offset: 2px;
      border-radius: 6px;
    }

    > svg {
      transition: rotate 0.2s ease;
    }
  }

  &__toggle[aria-expanded="true"] > svg,
  &__details[open] &__toggle > svg,
  &[open] > &__toggle > svg:last-child {
    rotate: 180deg;
  }

  // The link that opens this guide.
  &__toggle--help {
    gap: 8px;
    color: var(--checks-accent);
    font-weight: 500;

    &:hover {
      color: var(--checks-accent);
      text-decoration: underline;
      text-underline-offset: 3px;
    }
  }

  // ━━━ What the card check covers ━━━
  &__details {
    margin-block-start: 10px;
    font-size: 13px;
    line-height: 20px;

    dl {
      display: grid;
      grid-template-columns: 180px minmax(0, 1fr);
      gap: 12px 20px;
      margin: 4px 0 0;
    }

    dt {
      font-weight: 600;
    }

    dd {
      margin: 0;
      color: var(--sd-modern-muted);
      text-wrap: pretty;
    }
  }
}

// The app marks RTL only on .v-application, so :dir(rtl) never matches here.
.v-locale--is-rtl .b-product-location-checks__link {
  transform-origin: right;
}

.v-locale--is-rtl .b-product-location-checks__arrow,
.v-locale--is-rtl .b-product-location-checks__fork {
  scale: -1 1;
}

.v-locale--is-rtl .b-product-location-checks .sd-modern-eyebrow {
  letter-spacing: normal;
  text-transform: none; // Keeps "Stripe" readable inside Persian captions.
}

// The Vendor app uses a real dark theme, where the primary color alone is too dark for thin lines.
.v-theme--dark .b-product-location-checks {
  --checks-accent: color-mix(in srgb, rgb(var(--v-theme-primary)) 60%, rgb(var(--v-theme-on-surface)));
  --checks-accent-soft: color-mix(in srgb, rgb(var(--v-theme-primary)) 26%, rgb(var(--v-theme-surface)));
}

// ━━━ Dark mode inverts the content window: turn the coloured parts back and give them dark-surface tones ━━━
.smart-invert .s--card-window-content .b-product-location-checks {
  --checks-accent: color-mix(in srgb, rgb(var(--v-theme-primary)) 60%, rgb(var(--v-theme-surface)));
  --checks-accent-soft: color-mix(in srgb, rgb(var(--v-theme-primary)) 26%, rgb(var(--v-theme-on-surface)));
}

.smart-invert .s--card-window-content .b-product-location-checks__toggle--help,
.smart-invert .s--card-window-content .b-product-location-checks__tile--card,
.smart-invert .s--card-window-content .b-product-location-checks__link:not(.b-product-location-checks__link--idle),
.smart-invert .s--card-window-content .b-product-location-checks__box > svg,
.smart-invert .s--card-window-content .b-product-location-checks__arrow,
.smart-invert .s--card-window-content .b-product-location-checks__fork,
.smart-invert .s--card-window-content .b-product-location-checks__mark--ok,
.smart-invert .s--card-window-content .b-product-location-checks__mark--bad {
  filter: invert(1);
}

@keyframes location-check-across {
  from { transform: scaleX(0); opacity: 0; }
}

@keyframes location-check-down {
  from { transform: scaleY(0); opacity: 0; }
}

// ━━━ Narrow: one vertical path ━━━
@container location-checks (max-width: 659px) {
  .b-product-location-checks__panel {
    padding: 16px;
  }

  .b-product-location-checks__flow {
    grid-auto-flow: row;

    > li {
      flex-direction: row;
      gap: 14px;
    }

    > li:not(:last-child) .b-product-location-checks__step {
      padding-block-end: 18px;
    }
  }

  .b-product-location-checks__rail {
    flex: none;
    flex-direction: column;
    margin: 0;
  }

  .b-product-location-checks__link {
    flex-direction: column;
    min-height: 18px;
    margin: 4px 0;
    transform-origin: top;
    animation-name: location-check-down;

    &::before {
      border-block-start: 0;
      border-inline-start: 2px solid var(--link);
    }

    &::after {
      border: 4.5px solid transparent;
      border-block-start: 7px solid var(--link);
      border-block-end-width: 0;
    }

    &--idle::before {
      border-inline-start-style: dashed;
    }
  }

  .b-product-location-checks__step {
    gap: 10px;
    min-width: 0;
    padding-block-start: 1px;

    > div {
      flex: none;
      padding-inline-end: 0;
    }
  }

  .b-product-location-checks__hold {
    flex-direction: column;
  }

  .b-product-location-checks__box {
    flex-direction: row;
    align-self: stretch;
    gap: 12px;
    width: auto;

    > svg {
      margin-block-start: 1px;
    }
  }

  .b-product-location-checks__outcome {
    align-items: flex-start;
    min-height: 0;
  }

  .b-product-location-checks__fork {
    display: none;
  }

  .b-product-location-checks__arrow {
    display: block;
    align-self: flex-start;
    width: 12px;
    height: 24px;
    margin: 2px 18px;

    path:first-child {
      display: none;
    }

    path:last-child {
      display: inline;
    }
  }

  .b-product-location-checks__note > .v-btn {
    flex: 1 1 auto;
  }

  .b-product-location-checks__methods li > .sd-modern-status {
    text-align: end;
  }

  .b-product-location-checks__details dl {
    grid-template-columns: minmax(0, 1fr);
    gap: 2px;

    dt {
      margin-block-start: 10px;
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .b-product-location-checks__link {
    animation: none;
  }

  .b-product-location-checks__toggle > svg {
    transition: none;
  }
}
</style>
