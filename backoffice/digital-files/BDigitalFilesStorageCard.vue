<!--
  Digital files storage of the shop beside the files of a product: what is stored, what is free, what an upload adds
  to the cost, and why uploads are stopped. `storage` is `digital_files` of GET /shops/{id}/products/{id}/files.
  Vendors don't get these numbers.
-->
<template>
  <section class="sd-modern-widget b-digital-files-storage-card text-start" :aria-busy="!storage">
    <div class="b-digital-files-storage-card__title">
      <b-digital-files-icon name="storage" size="19" />
      <h2>{{ $t("product_file.digital_storage.title") }}</h2>
    </div>
    <p class="b-digital-files-storage-card__about">{{ $t("product_file.digital_storage.about") }}</p>

    <template v-if="storage">
      <div class="b-digital-files-storage-card__usage">
        <bdi dir="ltr">{{ stored.amount }} <span>{{ stored.unit }}</span></bdi>
        <p>{{ note }}</p>
      </div>
      <div
        v-if="state !== 'sample'"
        class="b-digital-files-storage-card__meter"
        role="img"
        :aria-label="`${size(storage.stored_bytes)} ${note}`"
      >
        <i v-for="part in parts" :key="part.tone" :class="`is-${part.tone}`" :style="{ inlineSize: `${part.width}%` }" />
      </div>

      <div v-if="state === 'on'" class="b-digital-files-storage-card__rows">
        <u-text-value-dashed v-for="[label, value] in costRows" :key="label">
          <template #label>{{ label }}</template>
          <span>{{ value }}</span>
        </u-text-value-dashed>
      </div>

      <div class="b-digital-files-storage-card__message" :class="{ 'is-warning': message.icon }" role="status">
        <p>
          <b-digital-files-icon v-if="message.icon" :name="message.icon" size="15" :class="{ 'is-stop': message.icon === 'stop' }" />
          <span><strong>{{ message.title }}</strong>{{ message.text }}</span>
        </p>
        <v-btn v-if="message.turnOn" :to="page({ open: 'on' })" block class="sd-modern-button sd-modern-button--primary" color="primary" variant="flat">
          <b-digital-files-icon name="power" size="17" />
          <span>{{ $t("shop_digital_files.turn_on") }}</span>
        </v-btn>
      </div>
    </template>
    <div v-else class="b-digital-files-storage-card__loading" aria-hidden="true"><i /><i /><i /><i /></div>

    <div class="b-digital-files-storage-card__rows is-limits">
      <u-text-value-dashed>
        <template #label>{{ $t("product_file.modern.max_file_size") }}</template>
        <span>{{ size(maxFileBytes, null) }}</span>
      </u-text-value-dashed>
      <u-text-value-dashed>
        <template #label>{{ $t("product_file.modern.product_file_count") }}</template>
        <span dir="ltr">{{ count(fileCount) }} / {{ count(20) }}</span>
      </u-text-value-dashed>
      <u-text-value-dashed>
        <template #label>{{ $t("product_file.modern.max_sample_size") }}</template>
        <span>{{ size(50 * MB) }}</span>
      </u-text-value-dashed>
    </div>

    <router-link :to="page(more.query)" class="b-digital-files-storage-card__more">
      {{ more.label }} <b-digital-files-icon name="forward" size="16" />
    </router-link>
  </section>
</template>

<script lang="ts">
import { ShopLicense } from "@selldone/core-js/enums/shop/ShopLicense";
import UTextValueDashed from "../../ui/text/value-dashed/UTextValueDashed.vue";
import BDigitalFilesIcon from "./BDigitalFilesIcon.vue";
import { digitalFilesFormat, GB, MB } from "./digitalFilesText";

export default {
  name: "BDigitalFilesStorageCard",
  components: { BDigitalFilesIcon, UTextValueDashed },
  mixins: [digitalFilesFormat],
  props: {
    shop: { type: Object, required: true },
    storage: { type: Object, default: null },
    maxFileBytes: { type: Number, required: true },
    fileCount: { type: Number, default: 0 },
    /** Files that are on their way: { size }. */
    uploads: { type: Array, default: () => [] },
    /** The file that was refused because it doesn't fit: { name, size }. */
    refused: { type: Object, default: null },
  },
  data: () => ({ MB }),
  computed: {
    state() {
      const { extended, free_bytes, limit_bytes, stored_bytes, uploads_blocked } = this.storage;
      if (uploads_blocked) return "unpaid";
      if (!extended && limit_bytes === null) return "sample"; // Only Selldone's official sample shops have no limit without Extended storage
      if (!extended) return stored_bytes > free_bytes ? "over" : this.refused ? "refused" : "free";
      if (limit_bytes && stored_bytes >= limit_bytes * 0.98) return "limit"; // Same rule as Settings › Digital files
      return "on";
    },
    plan() {
      return this.$t((ShopLicense[this.shop.license] ?? ShopLicense.FREE).name);
    },
    over() {
      return Math.max(0, this.storage.stored_bytes - this.storage.free_bytes);
    },
    left() {
      return Math.max(0, (this.storage.limit_bytes ?? Infinity) - this.storage.stored_bytes);
    },
    stored() {
      const bytes = this.storage.stored_bytes;
      const text = this.size(bytes).replace(/[\u2066\u2069]/g, "");
      return { amount: text.split(" ")[0], unit: text.split(" ")[1] };
    },
    note() {
      const { free_bytes, limit_bytes } = this.storage;
      const free = this.size(free_bytes, null);
      if (this.state === "sample") return this.$t("product_file.digital_storage.no_limit");
      if (this.state === "limit") return this.$t("product_file.digital_storage.of_limit", { limit: this.size(limit_bytes, null) });
      if (this.over && this.state !== "over") return this.$t("product_file.digital_storage.free_and_over", { free, plan: this.plan, over: this.size(this.over) });
      return this.$t("product_file.digital_storage.of_free", { free, plan: this.plan });
    },
    parts() {
      const { free_bytes, limit_bytes, stored_bytes } = this.storage;
      if (this.state === "over") return [{ tone: "error", width: 100 }];
      if (this.state === "limit") return [{ tone: "error", width: Math.min(100, (100 * stored_bytes) / limit_bytes) }];
      if (!this.over) return [{ tone: "free", width: (100 * stored_bytes) / free_bytes }];
      const free = (100 * free_bytes) / stored_bytes;
      return [{ tone: "free", width: free }, { tone: "paid", width: 100 - free }];
    },
    storagePrice() {
      return this.money(this.storage.prices.storage);
    },
    costRows() {
      return [
        [this.$t("shop_digital_files.extended"), this.$t("product_file.digital_storage.on")],
        [this.$t("product_file.digital_storage.price"), this.$t("product_file.digital_storage.price_value", { price: this.storagePrice })],
        [this.$t("product_file.digital_storage.cost_now"), this.$t("product_file.digital_storage.per_period", { amount: this.money(this.cost(this.over)) })],
      ];
    },
    /** What the card says below the meter: { icon?, title, text, turnOn? } */
    message() {
      const t = (key: string, named = {}) => this.$t(`product_file.digital_storage.${key}`, named);
      const { can_manage, deletes_at, extended, free_bytes, free_download_bytes, limit_bytes, prices, stored_bytes, unpaid } = this.storage;
      const free = this.size(free_bytes, null);

      if (this.state === "sample") return { title: t("sample"), text: t("sample_text") };
      if (this.state === "unpaid") {
        const known = unpaid?.missing != null;
        return {
          icon: "lock",
          title: t("stopped"),
          text: t(unpaid?.deletes_at ? (known ? "unpaid" : "unpaid_staff") : "unpaid_no_date", {
            amount: known ? this.money(unpaid.missing, unpaid.currency) : "",
            date: this.date(unpaid?.deletes_at),
          }),
        };
      }
      if (this.state === "over") {
        const text = t(can_manage ? (deletes_at ? "over" : "over_no_date") : deletes_at ? "over_staff" : "over_staff_no_date", {
          over: this.size(this.over),
          amount: this.money(this.cost(this.over)),
          date: this.date(deletes_at),
        });
        return { icon: "alert", title: t("stopped"), text, turnOn: can_manage };
      }
      if (this.state === "limit")
        return { icon: "stop", title: t("limit"), text: t("limit_text", { limit: this.size(limit_bytes, null), left: this.size(this.left) }) };

      if (this.refused) {
        const named = {
          name: `\u2068${this.refused.name}\u2069`,
          size: this.size(this.refused.size),
          left: this.size(this.left),
          limit: this.size(limit_bytes, null),
          amount: this.money(this.cost(stored_bytes + this.refused.size - free_bytes)),
        };
        return {
          icon: "alert",
          title: t("refused"),
          text: t(extended ? "refused_limit" : can_manage ? "refused_text" : "refused_staff", named),
          turnOn: !extended && can_manage,
        };
      }
      if (this.state === "free")
        return { title: t("no_cost"), text: t("no_cost_text", { left: this.size(this.left), price: this.storagePrice, free }) };

      const bytes = this.uploads.reduce((sum: number, file: any) => sum + file.size, 0);
      const download = this.money(prices.download);
      if (bytes)
        return {
          title: this.$t("product_file.digital_storage.selected", { n: this.count(this.uploads.length), size: this.size(bytes) }, this.uploads.length),
          text: t("selected_text", {
            amount: this.money(Math.max(0, this.cost(stored_bytes + bytes - free_bytes) - this.cost(this.over))),
            download,
          }),
        };
      return { title: "", text: t("extra", { price: this.storagePrice, download, free: this.size(free_download_bytes, null) }) };
    },
    more() {
      const key = { limit: "raise", over: "see_deleted", unpaid: "open" }[this.storage ? this.state : ""] ?? "title_page";
      const query = key === "raise" && this.storage.can_manage ? { open: "limits" } : undefined;
      return { label: this.$t(`product_file.digital_storage.more.${key}`), query };
    },
  },
  methods: {
    /** USD for 30 days, rounded to cents as in the bills. */
    cost(bytes: number) {
      return Math.round((Math.max(0, bytes) / GB) * this.storage.prices.storage * 100) / 100;
    },
    page(query?: Record<string, string>) {
      return { name: "BPageShopSettingDigitalFiles", params: { shop_id: this.shop.id }, query };
    },
  },
};
</script>

<style lang="scss" scoped>
.b-digital-files-storage-card.sd-modern-widget {
  --df-card-primary: #0061e0;
  --df-card-free: #2e9e5b;
  --df-card-error: #c2333a;
  --df-card-warning: #9a5b00;
  --df-card-warning-soft: rgba(224, 154, 0, 0.12);

  padding: 16px;
}

.b-digital-files-storage-card {
  &__title {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 22px;

    svg {
      color: var(--sd-modern-muted);
    }

    h2 {
      margin: 0;
      font-size: 15px;
      font-weight: 625;
      line-height: 22px;
    }
  }

  &__about {
    margin: 4px 0 0;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 18px;
  }

  &__usage {
    margin-block: 8px 12px;

    > bdi {
      display: inline-block;
      font-size: 27px;
      font-weight: 600;
      line-height: 34px;
      letter-spacing: -0.65px;
      font-variant-numeric: tabular-nums;

      > span {
        color: var(--sd-modern-muted);
        font-size: 15px;
        font-weight: 500;
        letter-spacing: 0;
      }
    }

    > p {
      margin: 0;
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 20px;
    }
  }

  &__meter {
    display: flex;
    gap: 2px;
    block-size: 5px;
    overflow: hidden;
    border-radius: 5px;
    background: rgba(var(--v-theme-on-surface), 0.07);

    > i {
      flex: 0 1 auto;
      min-inline-size: 3px;
      background: var(--df-card-primary);

      &.is-free {
        background: var(--df-card-free);
      }

      &.is-error {
        background: var(--df-card-error);
      }
    }
  }

  &__rows {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin-block-start: 10px;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 20px;

    &.is-limits {
      margin-block-start: 12px;
      padding-block-start: 10px;
      border-block-start: 1px solid var(--sd-modern-border);
    }

    :deep(.s--value-dashed) {
      align-items: baseline;
      gap: 5px;
      margin: 0;
      padding: 0;
      line-height: 20px;
    }

    :deep(.dashed-flex-space) {
      margin-inline: 0;
    }

    span {
      flex-shrink: 0;
      color: rgb(var(--v-theme-on-surface));
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }
  }

  &__message {
    margin-block-start: 12px;
    padding: 10px 12px;
    border-radius: 10px;
    background: rgba(var(--v-theme-on-surface), 0.04);
    font-size: 12px;
    line-height: 18px;

    &.is-warning {
      background: var(--df-card-warning-soft);
    }

    p {
      display: flex;
      gap: 8px;
      margin: 0;
      overflow-wrap: anywhere;
    }

    svg {
      margin-block-start: 1px;
      color: var(--df-card-warning);

      &.is-stop {
        color: var(--df-card-error);
      }
    }

    strong {
      display: block;
      font-weight: 600;
    }

    .v-btn {
      block-size: 36px;
      min-block-size: 36px;
      margin-block-start: 10px;
      padding-inline: 10px;
      font-size: 12.5px;

      svg {
        margin: 0;
        color: inherit;
      }

      :deep(.v-btn__content) {
        gap: 8px;
      }
    }
  }

  &__more {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-block-size: 28px;
    margin-block-start: 8px;
    color: var(--df-card-primary);
    font-size: 12px;
    font-weight: 500;
    line-height: 20px;
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }

  &__loading {
    display: grid;
    gap: 10px;
    margin-block: 12px;

    i {
      block-size: 14px;
      border-radius: 6px;
      background: rgba(var(--v-theme-on-surface), 0.07);
    }

    i:first-child {
      block-size: 28px;
      inline-size: 45%;
    }

    i:last-child {
      block-size: 72px;
      border-radius: 10px;
    }
  }
}

// The content window is inverted as a whole: each color is given as its opposite. The comment is what the merchant sees.
.smart-invert .s--card-window-content .b-digital-files-storage-card {
  --df-card-primary: #b26b00; // #4d94ff
  --df-card-free: #c0408c; // #3fbf73
  --df-card-error: #0f9691; // #f0696e
  --df-card-warning: #1f5bc5; // #e0a43a
  --df-card-warning-soft: rgba(31, 91, 197, 0.2);
}
</style>
