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

<!-- 🛒 Amazon: what the merchant's own catalog feed must return, with an example to copy. -->
<template>
  <details class="b-amazon-guide">
    <summary>
      <connect-icon name="help" :size="17" />
      <span>{{ $t("shop_connect.amazon.feed_help") }}</span>
      <connect-icon class="b-amazon-guide__chevron" name="down" :size="17" />
    </summary>
    <div class="b-amazon-guide__body">
      <ol>
        <li v-for="(step, index) in steps" :key="step">
          <span aria-hidden="true">{{ $n(index + 1) }}</span>
          <div>
            {{ $t(`shop_connect.amazon.${step}`) }}
            <code v-if="step === 'feed_request'" dir="ltr"
              >Authorization: Bearer &lt;feed-key&gt;</code
            >
            <pre v-if="step === 'feed_contract'" dir="ltr">{{ example }}</pre>
          </div>
        </li>
      </ol>
      <v-btn
        class="sd-modern-button sd-modern-button--inline"
        variant="text"
        @click="copy"
      >
        <connect-icon :name="copied ? 'tick' : 'copy'" :size="16" />
        {{
          $t(
            `shop_connect.onboarding.amazon.${copied ? "example_copied" : "copy_example"}`,
          )
        }}
      </v-btn>
    </div>
  </details>
</template>

<script lang="ts">
import ConnectIcon from "../../shop/add/ConnectIcon.vue";
import { AMAZON_FEED_EXAMPLE } from "./amazon.ts";

export default {
  name: "AmazonFeedGuide",
  components: { ConnectIcon },
  data: () => ({
    example: AMAZON_FEED_EXAMPLE,
    steps: ["feed_request", "feed_contract", "feed_items", "feed_optional"],
    copied: false,
  }),
  methods: {
    copy() {
      navigator.clipboard?.writeText(this.example).then(() => {
        this.copied = true;
        setTimeout(() => (this.copied = false), 2000);
      });
    },
  },
};
</script>

<style lang="scss" scoped>
.b-amazon-guide {
  padding: 0 16px;
  border: 1px solid var(--sd-modern-border);
  border-radius: 16px;
  > summary {
    display: flex;
    align-items: center;
    gap: 9px;
    min-height: 48px;
    font-size: 13px;
    font-weight: 500;
    line-height: 20px;
    list-style: none;
    cursor: pointer;
    &::-webkit-details-marker {
      display: none;
    }
    &:focus-visible {
      outline: 2px solid rgb(var(--v-theme-primary));
      outline-offset: 2px;
      border-radius: 8px;
    }
    > span {
      flex: 1;
    }
    > svg {
      color: var(--sd-modern-muted);
    }
  }
  &[open] &__chevron {
    transform: rotate(180deg);
  }
  &__body {
    padding-block-end: 16px;
  }
  ol {
    display: grid;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    gap: 10px;
    font-size: 12.5px;
    line-height: 19px;
    > span {
      flex: none;
      width: 18px;
      color: var(--sd-modern-muted);
      font-size: 11px;
      font-weight: 600;
    }
    > div {
      flex: 1;
      min-width: 0;
    }
  }
  code,
  pre {
    display: block;
    margin: 8px 0 4px;
    padding: 12px 14px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 12px;
    background: var(--sd-modern-inset);
    color: inherit;
    font-family: ui-monospace, "SFMono-Regular", Consolas, monospace;
    font-size: 11.5px;
    line-height: 18px;
    text-align: left;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .v-btn {
    margin-block-start: 8px;
    :deep(.v-btn__content) {
      gap: 6px;
    }
  }
}
</style>
