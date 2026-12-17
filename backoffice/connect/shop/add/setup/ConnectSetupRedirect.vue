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
  Explains a sign-in that happens at the provider: here → sign in there →
  approve → back here. Add-ons reuse it and pass `place` when the sign-in page
  has its own name (for example "Seller Central").
-->
<template>
  <div class="b-connect-redirect">
    <ol
      class="b-connect-redirect__flow"
      :aria-label="
        $t('shop_connect.onboarding.redirect.summary', { place: where })
      "
    >
      <li v-for="(step, index) in steps" :key="step.key">
        <!-- The arrow travels with the step after it, so a wrapped line never ends with one. -->
        <connect-icon
          v-if="index"
          class="b-connect-redirect__arrow"
          name="forward"
          :size="14"
        />
        <span
          class="b-connect-redirect__step"
          :class="{ 'b-connect-redirect__step--away': step.away }"
        >
          <connect-icon :name="step.icon" :size="15" />
          {{ step.label }}
        </span>
      </li>
    </ol>
    <p class="b-connect-redirect__body">
      {{
        $t("shop_connect.onboarding.redirect.body", {
          place: where,
          shop: shop.title || shop.name,
        })
      }}
    </p>
    <p class="b-connect-redirect__privacy">
      <connect-icon name="lock" :size="14" />
      <span>{{
        $t("shop_connect.onboarding.redirect.privacy", {
          name: connect.name,
          place: where,
        })
      }}</span>
    </p>
  </div>
</template>

<script lang="ts">
import ConnectIcon from "../ConnectIcon.vue";

export default {
  name: "ConnectSetupRedirect",
  components: { ConnectIcon },
  props: {
    shop: { type: Object, required: true },
    connect: { type: Object, required: true },
    /** Where the merchant signs in, when it is not simply the service name. */
    place: { type: String, default: null },
  },
  computed: {
    where() {
      return this.place || this.connect.name;
    },
    steps() {
      const t = (key: string) =>
        this.$t(`shop_connect.onboarding.redirect.${key}`, {
          place: this.where,
        });
      return [
        { key: "here", icon: "window", label: t("here") },
        { key: "sign_in", icon: "ne", label: t("sign_in"), away: true },
        { key: "approve", icon: "shield", label: t("approve"), away: true },
        { key: "back", icon: "check", label: t("back") },
      ];
    },
  },
};
</script>

<style lang="scss" scoped>
.b-connect-redirect {
  &__flow {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 6px;
    margin: 0;
    padding: 0;
    list-style: none;
    > li {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
    }
  }
  &__arrow {
    color: rgba(var(--v-theme-on-surface), 0.42);
  }
  &__step {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    box-sizing: border-box;
    min-height: 32px;
    padding: 4px 10px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 10px;
    background: rgb(var(--v-theme-surface));
    font-size: 12px;
    font-weight: 500;
    line-height: 17px;
    > svg {
      color: var(--sd-modern-muted);
    }
    // A step that happens at the provider.
    &--away {
      padding: 3.5px 9.5px;
      border: 1.5px solid rgb(var(--v-theme-primary));
      > svg {
        color: rgb(var(--v-theme-primary));
      }
    }
  }
  &__body {
    max-width: 600px;
    margin: 14px 0 0;
    font-size: 13px;
    line-height: 21px;
  }
  &__privacy {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    margin: 10px 0 0;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 19px;
    > svg {
      margin-block-start: 2px;
    }
  }
}
</style>
