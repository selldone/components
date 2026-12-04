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

<template xmlns:v-slot="http://www.w3.org/1999/XSL/Transform">
  <div
    class="b-valuation-form-condition"
    :class="{ 'b-valuation-form-condition--modern': modern }"
  >
    <template v-if="modern && can_add_conditions">
      <div class="b-valuation-form-condition__fields">
        <label>
          {{ $t("valuation_add.modern.first_condition") }}
          <select v-model="axios_x">
            <option :value="null">
              {{ $t("valuation_add.modern.choose_condition_field") }}
            </option>
            <option
              v-for="field in structure_valuation.filter(
                (item) => item.name !== axios_y?.name,
              )"
              :key="field.name"
              :value="field"
            >
              {{ field.title || field.name }}
            </option>
          </select>
        </label>
        <label>
          {{ $t("valuation_add.modern.second_condition") }}
          <select v-model="axios_y">
            <option :value="null">
              {{ $t("valuation_add.modern.choose_condition_field") }}
            </option>
            <option
              v-for="field in structure_valuation.filter(
                (item) => item.name !== axios_x?.name,
              )"
              :key="field.name"
              :value="field"
            >
              {{ field.title || field.name }}
            </option>
          </select>
        </label>
      </div>

      <div
        v-if="rulesReady && rowChoices.length && columnChoices.length"
        class="b-valuation-form-condition__matrix"
      >
        <table :aria-label="$t('valuation_add.modern.conditions_title')">
          <thead>
            <tr>
              <th scope="col">{{ axios_x.title || axios_x.name }}</th>
              <th
                v-for="column in columnChoices"
                :key="column.value"
                scope="col"
              >
                {{ column.label }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rowChoices" :key="row.value">
              <th scope="row">{{ row.label }}</th>
              <td v-for="column in columnChoices" :key="column.value">
                <label>
                  <input
                    type="checkbox"
                    :checked="isUnavailable(row.value, column.value)"
                    :aria-label="
                      $t('valuation_add.modern.condition_block_pair', {
                        first: row.label,
                        second: column.label,
                      })
                    "
                    @change="toggleCombination(row.value, column.value)"
                  />
                </label>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else class="sd-modern-subtitle b-valuation-form-condition__empty">
        {{ $t("valuation_add.modern.condition_choices_empty") }}
      </p>
    </template>

    <template v-else-if="can_add_conditions">
      <v-row no-gutters>
        <v-col class="p-1" cols="12" sm="6">
          <v-select
            v-model="axios_x"
            :items="
              structure_valuation.filter(
                (i) => !axios_y || i.name !== axios_y.name,
              )
            "
            clearable
            item-title="title"
            item-value="name"
            messages="First condition"
            return-object
            variant="solo"
          ></v-select>
        </v-col>
        <v-col class="p-1" cols="12" sm="6">
          <v-select
            v-model="axios_y"
            :items="
              structure_valuation.filter(
                (i) => !axios_x || i.name !== axios_x.name,
              )
            "
            clearable
            item-title="title"
            item-value="name"
            messages="Second condition"
            return-object
            variant="solo"
          ></v-select>
        </v-col>
      </v-row>

      <div
        v-if="rulesReady && axios_x && axios_y"
        :class="{ rtl: $vuetify.locale.isRtl }"
        class="cond-table small"
      >
        <!-- ▂▂▂▂▂▂▂▂▂▂▂ Header ▂▂▂▂▂▂▂▂▂▂▂ -->
        <div>
          <div class="cts"></div>
          <div
            v-for="x in axios_x.type === 'select'
              ? axios_x.selects
              : [`True`, `False`]"
            :key="x"
            class="cts"
          >
            <b>{{ x }}</b>
          </div>
        </div>

        <!-- ▂▂▂▂▂▂▂▂▂▂▂ Rows ▂▂▂▂▂▂▂▂▂▂▂ -->

        <div
          v-for="y in axios_y.type === 'select'
            ? axios_y.selects
            : [`${axios_y.name}-TRUE`, `${axios_y.name}-FALSE`]"
          :key="y"
        >
          <!-- ▂▂▂▂▂▂ Rows > First column ▂▂▂▂▂▂ -->

          <div class="cts">
            <b>{{ y }}</b>
          </div>

          <!-- ▂▂▂▂▂▂ Rows > Cells status ▂▂▂▂▂▂ -->

          <div
            v-for="x in axios_x.type === 'select'
              ? axios_x.selects
              : [`${axios_x.name}-TRUE`, `${axios_x.name}-FALSE`]"
            :key="'c' + x"
            class="cts"
          >
            <u-check
              :model-value="
                !(
                  modelValue.unavailable.includes(`${x}:${y}`) ||
                  modelValue.unavailable.includes(`${y}:${x}`)
                )
              "
              title="Change availability (in stock / out of stock)"
              @update:model-value="
                (val) =>
                  val
                    ? modelValue.unavailable
                        .remove(`${x}:${y}`)
                        .remove(`${y}:${x}`)
                    : modelValue.unavailable.add(`${x}:${y}`)
              "
            ></u-check>
          </div>
        </div>
      </div>
    </template>

    <div
      v-else
      :class="modern ? 'sd-modern-empty-state' : 'pa-12 text-center text-muted'"
    >
      <v-icon class="me-1">info_outline</v-icon>
      {{
        modern
          ? $t("valuation_add.modern.conditions_empty")
          : "It needs at least two selectable items."
      }}
    </div>
  </div>
</template>

<script lang="ts">
export default {
  name: "BValuationFormCondition",
  components: {},
  emits: ["update:modelValue"],
  props: {
    modelValue: {},
    modern: { type: Boolean, default: false },

    shop: {
      required: true,
      type: Object,
    },

    structure: {
      required: false,
      type: Array,
    },
  },

  data: () => ({
    axios_x: null,
    axios_y: null,

    collapse: false,
  }),

  computed: {
    structure_valuation() {
      return (
        this.structure &&
        this.structure.filter(
          (i) => ["select", "switch"].includes(i?.type) && i.name,
        )
      );
    },

    can_add_conditions() {
      return this.structure_valuation && this.structure_valuation.length >= 2;
    },
    rulesReady() {
      return Array.isArray(this.modelValue?.unavailable);
    },
    rowChoices() {
      return this.choicesFor(this.axios_x);
    },
    columnChoices() {
      return this.choicesFor(this.axios_y);
    },
  },

  watch: {
    structure_valuation(fields) {
      if (!this.modern) return;
      if (this.axios_x && !fields?.includes(this.axios_x)) this.axios_x = null;
      if (this.axios_y && !fields?.includes(this.axios_y)) this.axios_y = null;
    },
    can_add_conditions() {
      this.autoSelect();
    },
  },
  created() {
    this.check();
    this.autoSelect();
  },
  methods: {
    choicesFor(field) {
      if (!field) return [];
      if (field.type === "switch") {
        return [
          {
            value: `${field.name}-TRUE`,
            label: field.true_title || this.$t("global.actions.yes"),
          },
          {
            value: `${field.name}-FALSE`,
            label: field.false_title || this.$t("global.actions.no"),
          },
        ];
      }
      return Array.isArray(field.selects)
        ? field.selects.map((value) => ({ value, label: value }))
        : [];
    },
    isUnavailable(x, y) {
      return (
        this.modelValue.unavailable.includes(`${x}:${y}`) ||
        this.modelValue.unavailable.includes(`${y}:${x}`)
      );
    },
    toggleCombination(x, y) {
      if (this.isUnavailable(x, y)) {
        this.modelValue.unavailable.remove(`${x}:${y}`).remove(`${y}:${x}`);
      } else {
        this.modelValue.unavailable.add(`${x}:${y}`);
      }
    },
    check() {
      let conditions = this.modelValue;

      if (!conditions || Array.isArray(conditions)) {
        conditions = { unavailable: [] };
      } else if (
        !conditions.unavailable ||
        !Array.isArray(conditions.unavailable)
      ) {
        conditions.unavailable = [];
      }

      this.$emit("update:modelValue", conditions);
    },

    autoSelect() {
      if (this.can_add_conditions && !this.axios_x && !this.axios_y) {
        this.axios_x = this.structure_valuation[0];
        this.axios_y = this.structure_valuation[1];
      }
    },
  },
};
</script>

<style lang="scss" scoped>
.cond-table {
  overflow-x: auto;
  text-align: center;

  & > div {
    display: flex;

    &:first-child {
      // First row (Header)
      .cts {
        border-top: 1px solid #dee2e6;

        &:first-child {
          // First top left cell
          border-top: none;
          border-left: none;
          background: unset;
        }
      }
    }
  }

  .cts {
    // All cells
    padding: 6px;
    width: 72px;
    min-width: 72px;
    border-right: 1px solid #dee2e6;
    border-bottom: 1px solid #dee2e6;
    background: #fff;

    &:first-child {
      // First column
      width: 120px;
      min-width: 120px;

      text-align: start;
      border-left: 1px solid #dee2e6;
    }
  }

  &.rtl {
    & > div {
      &:first-child {
        .cts {
          &:first-child {
            border-right: none;
            border-left: 1px solid #dee2e6;
          }
        }
      }
    }

    .cts {
      border-right: unset;
      border-left: 1px solid #dee2e6 !important;

      &:first-child {
        border-left: unset;
        border-right: 1px solid #dee2e6;
      }
    }
  }
}

.b-valuation-form-condition--modern {
  min-width: 0;

  .b-valuation-form-condition__fields {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 140px), 1fr));
    gap: 12px;
    margin-block-end: 12px;

    label {
      min-width: 0;
      font-size: 13px;
      font-weight: 500;
    }

    select {
      display: block;
      width: 100%;
      min-height: 41px;
      margin-block-start: 5px;
      padding-block: 7px;
      padding-inline: 10px;
      border: 1px solid var(--sd-modern-border, rgba(var(--v-theme-on-surface), 0.14));
      border-radius: 8px;
      background: rgb(var(--v-theme-surface));
      color: rgb(var(--v-theme-on-surface));
      appearance: auto;
      font: inherit;
      font-weight: 400;
    }
  }

  .b-valuation-form-condition__matrix {
    max-width: 100%;
    overflow-x: auto;

    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
    }

    th,
    td {
      min-width: 44px;
      border-block-end: 1px solid var(--sd-modern-border, rgba(var(--v-theme-on-surface), 0.09));
      text-align: center;
    }

    th {
      padding: 5px 4px;
      overflow-wrap: anywhere;
      font-weight: 500;

      &:first-child {
        text-align: start;
      }
    }

    label {
      display: grid;
      min-height: 44px;
      place-items: center;
      cursor: pointer;
    }

    input {
      margin: 0;
      accent-color: rgb(var(--v-theme-primary));
    }
  }

  :is(select, input):focus-visible {
    outline: 2px solid rgb(var(--v-theme-primary));
    outline-offset: 2px;
  }

  .b-valuation-form-condition__empty {
    margin: 0;
  }

  @media (pointer: coarse) {
    .b-valuation-form-condition__fields select {
      min-height: 44px;
      font-size: 16px;
    }
  }
}
</style>
