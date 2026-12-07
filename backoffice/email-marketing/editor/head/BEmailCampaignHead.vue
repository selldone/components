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

<template>
  <!-- Campaign tab page head: status and E-id stay in the campaign header above. -->
  <header class="b-email-campaign-head">
    <span
      class="b-email-campaign-head__thumb"
      :style="{ '--b-email-head-hue': hue }"
      aria-hidden="true"
      ><span /><span /><span /><span
    /></span>
    <div class="b-email-campaign-head__identity">
      <h1 class="b-email-campaign-head__name">
        {{ name || $t("email_builder.workspace.untitled") }}
      </h1>
      <p v-if="$slots.meta" class="b-email-campaign-head__meta">
        <slot name="meta" />
      </p>
    </div>
    <div v-if="$slots.actions" class="b-email-campaign-head__actions">
      <slot name="actions" />
    </div>
  </header>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export default defineComponent({
  name: "BEmailCampaignHead",
  props: {
    name: { type: String, default: null },
    // Brand color 1 of the email design, so the thumb looks like this email.
    color: { type: String, default: null },
  },
  computed: {
    hue() {
      return /^#[0-9a-f]{3,8}$/i.test(this.color || "")
        ? this.color
        : "rgb(var(--v-theme-primary))";
    },
  },
});
</script>

<style lang="scss" scoped>
.b-email-campaign-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px 20px;

  &__thumb {
    display: flex;
    flex-direction: column;
    gap: 3px;
    flex: 0 0 40px;
    width: 40px;
    height: 48px;
    padding: 4px;
    box-sizing: border-box;
    border-radius: 8px;
    border: 1px solid var(--sd-modern-border);
    background: #fff;

    > span {
      border-radius: 2px;
      background: #e3e5e9;
      height: 3px;
    }
    > span:nth-child(1) {
      height: 15px;
      border-radius: 3px;
      background: var(--b-email-head-hue);
    }
    > span:nth-child(2) {
      width: 80%;
      background: #d5d8de;
    }
    > span:nth-child(3) {
      width: 60%;
    }
    > span:nth-child(4) {
      height: 6px;
      width: 50%;
      margin-top: auto;
      background: var(--b-email-head-hue);
      opacity: 0.55;
    }
  }

  &__identity {
    display: flex;
    flex-direction: column;
    flex: 1 1 360px;
    min-width: 0;
  }

  &__name {
    margin: 0;
    font-size: 22px;
    font-weight: 600;
    line-height: 30px;
    overflow-wrap: anywhere;
  }

  &__meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 12px;
    margin: 2px 0 0;
    font-size: 12px;
    line-height: 17px;
    color: var(--sd-modern-muted);
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    margin-inline-start: auto;
  }
}
</style>
