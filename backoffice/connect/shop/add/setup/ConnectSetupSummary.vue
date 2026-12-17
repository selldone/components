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
  "What happens": the data that moves, the steps after connecting and what
  disconnecting does. Everything is read from the catalog entry and its mode;
  a service's add-on can name its data and its removal more precisely.
-->
<template>
  <aside
    class="sd-modern-widget b-connect-summary"
    :aria-label="$t('shop_connect.onboarding.summary.title')"
  >
    <h2>{{ $t("shop_connect.onboarding.summary.title") }}</h2>

    <h3>{{ $t("shop_connect.onboarding.summary.data_title") }}</h3>
    <ul class="b-connect-summary__data">
      <li v-for="row in rows" :key="row.key">
        <span class="b-connect-summary__icon">
          <connect-icon :name="row.icon" :size="16" />
        </span>
        <span class="b-connect-summary__copy">
          <span class="b-connect-summary__name">
            {{ row.label }}
            <span class="b-connect-summary__route">
              {{ row.from }}
              <connect-icon name="forward" :size="12" />
              <span class="sr-only">{{
                $t("shop_connect.onboarding.summary.to")
              }}</span>
              {{ row.to }}
            </span>
          </span>
          <span class="b-connect-summary__text">{{ row.text }}</span>
        </span>
      </li>
    </ul>

    <h3 class="b-connect-summary__divided">
      {{ $t("shop_connect.onboarding.summary.after_title") }}
    </h3>
    <ol class="b-connect-summary__steps">
      <li v-for="(step, index) in after" :key="index">
        <span aria-hidden="true">{{ $n(index + 1) }}</span>
        <span>{{ step }}</span>
      </li>
    </ol>

    <h3 class="b-connect-summary__divided">
      {{ $t("shop_connect.onboarding.summary.leave_title") }}
    </h3>
    <p class="b-connect-summary__leave">{{ leave }}</p>
  </aside>
</template>

<script lang="ts">
import ConnectIcon from "../ConnectIcon.vue";
import { dataMoves } from "../connectSetup.ts";

/** Modes with their own wording; any other mode reads as a plain service. */
const MODES = ["Dropshipping", "Migration", "Marketplace"];

export default {
  name: "ConnectSetupSummary",
  components: { ConnectIcon },
  props: {
    connect: { type: Object, required: true },
    /** The add-on's own list of what moves (`ConnectDataFlow[]`). */
    data: { type: Array, default: null },
    /** What disconnecting does, when the service's add-on says something else. */
    removal: { type: String, default: null },
  },
  computed: {
    mode() {
      return MODES.includes(this.connect.mode) ? this.connect.mode : "Other";
    },
    rows() {
      const name = this.connect.name;
      const selldone = this.$t("global.selldone");
      return dataMoves(this.connect, this.data).map((move) => {
        const base = `shop_connect.onboarding.summary.data.${move.resource}_${move.incoming ? "in" : "out"}`;
        // A mode can say it more precisely than the general line.
        const exact = `${base}_${this.mode.toLowerCase()}`;
        return {
          key: move.key,
          icon: move.icon,
          label: this.$t(move.label || `global.commons.${move.resource}`),
          from: move.incoming ? name : selldone,
          to: move.incoming ? selldone : name,
          text: this.$t(move.text || (this.$te(exact) ? exact : base), {
            name,
          }),
        };
      });
    },
    after() {
      return this.$tm(`shop_connect.onboarding.summary.after.${this.mode}`).map(
        (step) => this.$rt(step),
      );
    },
    leave() {
      if (this.removal) return this.removal;
      const key =
        this.mode === "Migration"
          ? "remove_migration"
          : this.mode === "Dropshipping"
            ? "remove_dropshipping"
            : "remove_service";
      return this.$t(`shop_connect.workspace.${key}`, {
        name: this.connect.name,
      });
    },
  },
};
</script>

<style lang="scss" scoped>
.b-connect-summary {
  padding: 20px 20px 22px;
  h2 {
    margin: 0 0 14px;
    font-size: 15px;
    font-weight: 600;
    line-height: 22px;
  }
  // The modern caption: small, light and widely spaced.
  h3 {
    margin: 0 0 10px;
    color: var(--sd-modern-muted);
    font-size: 10px;
    font-weight: 400;
    line-height: 15px;
    letter-spacing: 0.65px;
    text-transform: uppercase;
  }
  h3.b-connect-summary__divided {
    margin-block-start: 18px;
    padding-block-start: 16px;
    border-block-start: 1px solid var(--sd-modern-border);
  }
  &__data,
  &__steps {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  &__data {
    gap: 12px;
    > li {
      display: flex;
      align-items: flex-start;
      gap: 11px;
    }
  }
  &__icon {
    display: grid;
    place-items: center;
    flex: none;
    width: 30px;
    height: 30px;
    border-radius: 9px;
    color: var(--sd-modern-muted);
    background: var(--sd-modern-inset);
  }
  &__copy {
    min-width: 0;
  }
  &__name {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 2px 8px;
    font-size: 13px;
    font-weight: 500;
    line-height: 20px;
  }
  &__route {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: var(--sd-modern-muted);
    font-size: 11px;
    font-weight: 400;
    line-height: 16px;
    white-space: nowrap;
  }
  &__text {
    display: block;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 18px;
  }
  &__steps {
    gap: 8px;
    > li {
      display: flex;
      gap: 10px;
      font-size: 12.5px;
      line-height: 19px;
      > :first-child {
        flex: none;
        width: 18px;
        color: var(--sd-modern-muted);
        font-size: 11px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
    }
  }
  &__leave {
    margin: 0;
    font-size: 12.5px;
    line-height: 19px;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}
</style>
