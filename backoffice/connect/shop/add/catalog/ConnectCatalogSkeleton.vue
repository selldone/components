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
  The catalog while it loads: one section heading and six cards, each with
  the same boxes as ConnectCatalogCard, so nothing jumps when services arrive.
-->
<template>
  <div class="b-connect-catalog-skeleton" role="status" :aria-label="label">
    <div class="b-connect-catalog-skeleton__group"><i></i><i></i></div>
    <div class="b-connect-catalog-skeleton__grid" aria-hidden="true">
      <div v-for="n in 6" :key="n" class="b-connect-catalog-skeleton__card">
        <span
          ><i></i><span><i></i><i></i></span
        ></span>
        <span><i></i><i></i></span>
        <span><i></i><i></i></span>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
export default {
  name: "ConnectCatalogSkeleton",
  props: {
    /** What a screen reader announces while the boxes are shown. */
    label: { type: String, required: true },
  },
};
</script>

<style lang="scss" scoped>
.b-connect-catalog-skeleton {
  i {
    display: block;
    border-radius: 6px;
    background: rgba(var(--v-theme-on-surface), 0.07);
  }
  &__group {
    display: grid;
    gap: 8px;
    margin: 28px 0 12px;
    > i:first-child {
      width: min(230px, 60%);
      height: 16px;
      margin-block: 3px;
    }
    > i:last-child {
      width: min(460px, 90%);
      height: 11px;
      margin-block: 4px;
    }
  }
  &__grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
    gap: 14px;
  }
  &__card {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 16px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 18px;
    background: rgb(var(--v-theme-surface));
    > span {
      display: flex;
      gap: 6px;
    }
    // Logo, name and access line.
    > span:nth-child(1) {
      align-items: center;
      gap: 12px;
      > i {
        flex: none;
        width: 44px;
        height: 44px;
        border-radius: 12px;
      }
      > span {
        display: grid;
        flex: 1;
        gap: 7px;
        > i:first-child {
          width: 46%;
          height: 14px;
        }
        > i:last-child {
          width: 62%;
          height: 10px;
        }
      }
    }
    // Two lines of description.
    > span:nth-child(2) {
      display: grid;
      align-content: center;
      gap: 7px;
      min-height: 38px;
      > i {
        height: 11px;
      }
      > i:first-child {
        width: 94%;
      }
      > i:last-child {
        width: 70%;
      }
    }
    // Data tags.
    > span:nth-child(3) > i {
      width: 78px;
      height: 21px;
      border-radius: 7px;
      &:last-child {
        width: 68px;
      }
    }
  }
}
</style>
