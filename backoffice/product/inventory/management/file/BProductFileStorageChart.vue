<template>
  <figure class="b-product-file-storage text-start">
    <figcaption class="b-product-file-storage__caption">
      {{ $t("product_file.modern.product_storage") }}.
      {{ $t("product_file.modern.product_storage_help") }}
    </figcaption>
    <template v-if="slices.length">
      <p class="b-product-file-storage__total">
        <bdi dir="ltr">{{ totalParts.amount }} <span>{{ totalParts.unit }}</span></bdi>
      </p>
      <ul class="b-product-file-storage__formats">
        <li v-for="slice in slices" :key="slice.key" class="b-product-file-storage__format">
          <v-tooltip
            :model-value="tooltipKey === slice.key"
            :open-on-focus="true"
            :open-on-click="false"
            interactive
            location="top"
            content-class="sd-modern-tooltip text-start"
            @update:model-value="setTooltip(slice.key, $event)"
          >
            <template #activator="{ props }">
              <button
                v-bind="props"
                type="button"
                class="b-product-file-storage__row"
                @click="setTooltip(slice.key, true)"
                @keydown.esc.stop="setTooltip(slice.key, false)"
              >
                <bdi class="b-product-file-storage__label">{{ slice.label }}</bdi>
                <span class="b-product-file-storage__track" aria-hidden="true">
                  <span
                    class="b-product-file-storage__fill"
                    :style="{ inlineSize: `${(slice.value / total) * 100}%`, backgroundColor: slice.color }"
                  />
                </span>
                <bdi class="b-product-file-storage__value" dir="ltr">{{ formatBytes(slice.value) }}</bdi>
              </button>
            </template>
            <div class="b-product-file-storage-tooltip text-start">
              <div class="b-product-file-storage-tooltip__title">
                <strong><bdi>{{ slice.label }}</bdi></strong>
                <span dir="ltr">{{ formatBytes(slice.value) }}</span>
              </div>
              <ul>
                <li v-for="member in slice.members.slice(0, 5)" :key="member.key">
                  <bdi>{{ member.label }}</bdi>
                  <span dir="ltr">{{ formatBytes(member.value) }}</span>
                </li>
              </ul>
              <p v-if="slice.members.length > 5">
                {{
                  $t("product_file.modern.more_files", {
                    count: slice.members.length - 5,
                  })
                }}
              </p>
            </div>
          </v-tooltip>
        </li>
      </ul>
    </template>
    <p v-else class="b-product-file-storage__empty">
      {{ $t("product_file.modern.no_stored_files") }}
    </p>
  </figure>
</template>

<script lang="ts">
import numeral from "numeral";
import {
  PALETTE,
  REST_COLOR,
} from "../../../../../ui/chart/donut-leader/donutSlices";

export default {
  name: "BProductFileStorageChart",
  props: {
    files: { type: Array, required: true },
  },
  data: () => ({ tooltipKey: null as string | null }),
  computed: {
    storedFiles() {
      return this.files
        .filter(
          (file) => file && !file.uploading && Number.isSafeInteger(file.size) && file.size > 0,
        )
        .map((file, index) => ({
          key: `file-${file.id ?? index}`,
          label: String(file.name ?? ""),
          value: file.size,
        }))
        .sort((a, b) => b.value - a.value);
    },
    total() {
      return this.storedFiles.reduce((sum, file) => sum + file.value, 0);
    },
    totalParts() {
      const [amount, unit] = this.formatBytes(this.total).split(" ");
      return { amount, unit };
    },
    formatGroups() {
      const groups = new Map();
      this.storedFiles.forEach((file) => {
        const dot = file.label.lastIndexOf(".");
        const format =
          dot > 0 && dot < file.label.length - 1
            ? file.label.slice(dot + 1).toUpperCase()
            : "";
        const key = format ? `format-${format}` : "format-none";
        if (!groups.has(key))
          groups.set(key, {
            key,
            label: format || this.$t("product_file.modern.unknown_format"),
            value: 0,
            members: [],
          });
        const group = groups.get(key);
        group.value += file.value;
        group.members.push(file);
      });
      return [...groups.values()].sort((a, b) => b.value - a.value);
    },
    slices() {
      const individual =
        this.formatGroups.length > 6
          ? this.formatGroups.slice(0, 5)
          : this.formatGroups;
      const rest = this.formatGroups.slice(individual.length);
      const slices = individual.map((group, index) => ({
        ...group,
        color: PALETTE[index],
      }));
      if (rest.length)
        slices.push({
          key: "other-formats",
          label: this.$t("product_file.modern.other_formats", {
            count: rest.length,
          }),
          value: rest.reduce((sum, group) => sum + group.value, 0),
          color: REST_COLOR,
          members: rest
            .flatMap((group) => group.members)
            .sort((a, b) => b.value - a.value),
        });
      return slices;
    },
  },
  methods: {
    setTooltip(key: string, open: boolean) {
      if (open) this.tooltipKey = key;
      else if (this.tooltipKey === key) this.tooltipKey = null;
    },
    formatBytes(value) {
      return numeral(value).format("0.[0] ib");
    },
  },
};
</script>

<style scoped lang="scss">
.b-product-file-storage {
  position: relative;
  min-width: 0;
  margin: 0;

  &__caption {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  &__empty {
    margin: 4px 0 0;
    padding-block: 16px;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 19px;
  }
  &__total {
    margin: 10px 0 5px;
    font-size: 27px;
    font-weight: 600;
    line-height: 34px;
    letter-spacing: -.65px;
    font-variant-numeric: tabular-nums;
  }
  &__total span {
    color: var(--sd-modern-muted);
    font-size: 15px;
    font-weight: 500;
    letter-spacing: 0;
  }
  &__formats {
    display: grid;
    grid-template-columns: minmax(36px, 1fr) minmax(18px, 2fr) max-content;
    column-gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  &__format,
  &__row {
    display: grid;
    grid-template-columns: subgrid;
    grid-column: 1 / -1;
  }
  &__row {
    min-block-size: 24px;
    align-items: center;
    padding: 2px 0;
    border: 0;
    border-radius: 6px;
    color: inherit;
    background: transparent;
    font: inherit;
    font-size: 11px;
    line-height: 16px;
    text-align: start;
  }
  &__row:focus-visible {
    outline: 2px solid rgb(var(--v-theme-primary));
    outline-offset: 2px;
  }
  &__label {
    overflow-wrap: anywhere;
  }
  &__value {
    justify-self: end;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  &__track,
  &__fill {
    display: block;
    block-size: 5px;
    border-radius: 3px;
  }
  &__track {
    background: var(--sd-modern-inset);
  }
  &__fill {
    min-inline-size: 1px;
  }
  @media (max-width: 645px), (pointer: coarse) {
    &__row {
      min-block-size: 44px;
    }
  }
}
.smart-invert .b-product-file-storage__fill {
  filter: invert(1);
}
.b-product-file-storage-tooltip {
  max-block-size: 220px;
  overflow: auto;
  font-size: 12px;
  line-height: 19px;

  &__title {
    display: flex;
    gap: 12px;
    justify-content: space-between;
    align-items: baseline;
  }
  &__title strong {
    min-width: 0;
    font-weight: 500;
  }
  &__title > span,
  li > span {
    flex-shrink: 0;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  ul {
    display: grid;
    gap: 7px;
    padding: 0;
    margin: 10px 0 0;
    list-style: none;
  }
  li {
    display: flex;
    gap: 12px;
    justify-content: space-between;
    align-items: baseline;
  }
  li bdi {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  p {
    margin: 9px 0 0;
    color: var(--sd-modern-muted);
  }
}
</style>
