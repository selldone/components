<template>
  <section class="b-product-location-rules text-start">
    <div class="b-product-location-rules__head">
      <h3>{{ $t("product_location_restrictions.rules.title") }}</h3>
      <v-tooltip
        location="top"
        content-class="sd-modern-tooltip text-start"
        :open-on-click="true"
        :open-on-focus="true"
      >
        <template #activator="{ props }">
          <v-btn
            v-bind="props"
            :aria-label="$t('product_location_restrictions.rules.how')"
            class="sd-modern-icon-button sd-modern-info-button"
            icon="info_outline"
            variant="text"
          />
        </template>
        {{ $t("product_location_restrictions.rules.priority") }}
      </v-tooltip>
      <v-btn
        v-if="modelValue.length"
        :disabled="disabled || modelValue.length >= ruleLimit"
        class="sd-modern-button sd-modern-button--small b-product-location-rules__add"
        color="primary"
        prepend-icon="add"
        variant="text"
        @click="editRule(-1, $event.currentTarget)"
      >
        {{ $t("product_location_restrictions.rules.add") }}
      </v-btn>
    </div>
    <p class="b-product-location-rules__subtitle">
      {{ $t("product_location_restrictions.rules.subtitle") }}
    </p>

    <!-- No rules: one clear way in. -->
    <div v-if="!modelValue.length" class="b-product-location-rules__empty">
      <v-icon size="22" aria-hidden="true">add_location_alt</v-icon>
      <div>
        <strong>{{ $t("product_location_restrictions.rules.empty_title") }}</strong>
        <p>{{ $t("product_location_restrictions.rules.empty_text") }}</p>
      </div>
      <div class="b-product-location-rules__empty-actions">
        <slot name="empty-actions" />
        <v-btn
          :disabled="disabled"
          class="sd-modern-button sd-modern-button--form sd-modern-button--primary"
          color="primary"
          prepend-icon="add"
          variant="flat"
          @click="editRule(-1, $event.currentTarget)"
        >
          {{ $t("product_location_restrictions.rules.add") }}
        </v-btn>
      </div>
    </div>

    <!-- Rules grouped by what they do; order does not matter because exclusions always win. -->
    <div
      v-for="group in groups"
      :key="group.effect"
      class="b-product-location-rules__group"
    >
      <p class="sd-modern-eyebrow b-product-location-rules__caption">
        <v-icon
          :class="`b-product-location-rules__mark--${group.effect}`"
          size="16"
          aria-hidden="true"
          >{{ group.effect === "include" ? "task_alt" : "block" }}</v-icon
        >
        {{ $t(`product_location_restrictions.rules.group_${group.effect}`) }}
        <span>· {{ group.items.length }}</span>
      </p>
      <ul class="b-product-location-rules__list">
        <li v-for="{ rule, index } in group.items" :key="index">
          <flag :iso="rule.country" :squared="false" />
          <div class="b-product-location-rules__place">
            <strong>{{ getCountryName(rule.country) }}</strong>
            <span>{{ areaText(rule) }}</span>
          </div>
          <v-btn
            :aria-label="$t('product_location_restrictions.rules.edit')"
            :disabled="disabled"
            class="sd-modern-icon-button"
            icon
            size="small"
            variant="text"
            @click="editRule(index, $event.currentTarget)"
          >
            <v-icon size="18" aria-hidden="true">edit</v-icon>
            <v-tooltip
              activator="parent"
              location="top"
              content-class="sd-modern-tooltip text-start"
              :open-on-focus="true"
              >{{ $t("product_location_restrictions.rules.edit") }}</v-tooltip
            >
          </v-btn>
          <v-btn
            :aria-label="$t('product_location_restrictions.rules.remove')"
            :disabled="disabled"
            class="sd-modern-icon-button"
            icon
            size="small"
            variant="text"
            @click="removeRule(index)"
          >
            <v-icon size="18" aria-hidden="true">close</v-icon>
            <v-tooltip
              activator="parent"
              location="top"
              content-class="sd-modern-tooltip text-start"
              :open-on-focus="true"
              >{{ $t("product_location_restrictions.rules.remove") }}</v-tooltip
            >
          </v-btn>
        </li>
      </ul>
    </div>

    <p v-if="modelValue.length >= ruleLimit" class="b-product-location-rules__subtitle">
      {{ $t("product_location_restrictions.rules.limit", { count: ruleLimit }) }}
    </p>

    <details class="b-product-location-rules__examples" @toggle="showExamples = $event.target.open">
      <summary>
        <v-icon class="b-product-location-rules__chevron" size="18" aria-hidden="true">expand_more</v-icon>
        {{ $t("product_location_restrictions.rules.examples") }}
      </summary>
      <ul class="d-sr-only">
        <li v-for="example in examples" :key="example.kind">
          {{ $t(`product_location_restrictions.rules.example_${example.kind}`) }}
        </li>
      </ul>
      <div v-if="showExamples" aria-hidden="true" class="sd-modern-illustration b-product-location-rules__stage">
        <div v-for="example in examples" :key="example.kind" class="b-product-location-rules__story">
          <div class="b-product-location-rules__sample">
            <span v-for="line in example.lines" :key="line.text">
              <strong>{{ $t(`product_location_restrictions.rules.${line.effect}`) }}</strong> · <bdi>{{ line.text }}</bdi>
            </span>
          </div>
          <svg
            class="sd-modern-illustration__icon b-product-location-rules__arrow"
            viewBox="0 0 24 24"
            focusable="false"
          >
            <path d="M3 12h17m-7-7 7 7-7 7" />
          </svg>
          <div class="b-product-location-rules__result">
            {{ $t(`product_location_restrictions.rules.example_${example.kind}`) }}
          </div>
        </div>
      </div>
    </details>

    <!-- ██████████████████████ Dialog > Add / edit rule ██████████████████████ -->
    <v-dialog v-model="dialog" :aria-label="dialogTitle" max-width="620" scrollable @after-leave="returnFocus">
      <v-card
        tag="form"
        class="b-product-location-rule-dialog sd-modern-widget text-start"
        :theme="USER()?.preferences?.dark ? 'dark' : 'light'"
        @submit.prevent="applyRule"
      >
        <header class="b-product-location-rule-dialog__header">
          <v-icon size="22" aria-hidden="true">{{
            editingIndex < 0 ? "add_location_alt" : "edit_location_alt"
          }}</v-icon>
          <div>
            <h2>{{ dialogTitle }}</h2>
            <p>{{ $t("product_location_restrictions.rules.dialog_subtitle") }}</p>
          </div>
          <v-btn
            :aria-label="$t('global.actions.close')"
            class="sd-modern-icon-button b-product-location-rule-dialog__close"
            icon
            type="button"
            variant="text"
            @click="dialog = false"
          >
            <v-icon size="16" aria-hidden="true">close</v-icon>
            <v-tooltip
              activator="parent"
              location="top"
              content-class="sd-modern-tooltip text-start"
              :open-on-focus="true"
              >{{ $t("global.actions.close") }}</v-tooltip
            >
          </v-btn>
        </header>

        <v-card-text class="b-product-location-rule-dialog__body">
          <ol class="sd-modern-steps">
            <li class="sd-modern-step">
              <span class="sd-modern-step__number" aria-hidden="true">1</span>
              <h3 class="sd-modern-step__title">{{ $t("product_location_restrictions.rules.step_effect") }}</h3>
              <div class="sd-modern-step__body">
                <u-smart-select
                  v-model="draft.effect"
                  :aria-label="$t('product_location_restrictions.rules.step_effect')"
                  :items="effectOptions"
                  accessible
                  border
                  class="sd-modern-smart-select sd-modern-smart-select--columns"
                  force-show-all
                  item-description="description"
                  item-icon="icon"
                  item-text="title"
                  item-value="value"
                />
              </div>
            </li>

            <li class="sd-modern-step">
              <span class="sd-modern-step__number" aria-hidden="true">2</span>
              <h3 class="sd-modern-step__title">{{ $t("product_location_restrictions.rules.step_place") }}</h3>
              <div class="sd-modern-step__body b-product-location-rule-dialog__fields">
                <s-country-select
                  :model-value="draft.country || null"
                  :filter="countries"
                  :label="$t('global.commons.country')"
                  class="sd-modern-underlined-field"
                  hide-details
                  item-value="alpha2"
                  @update:model-value="changeCountry"
                />

                <div>
                  <p id="b-product-location-rule-area" class="sd-modern-label">
                    {{ $t("product_location_restrictions.rules.kind") }}
                  </p>
                  <v-btn-toggle
                    v-model="draft.kind"
                    aria-labelledby="b-product-location-rule-area"
                    class="sd-modern-segmented"
                    mandatory
                    @update:model-value="clearValues"
                  >
                    <v-btn v-for="kind in kinds" :key="kind.value" :value="kind.value" type="button">
                      {{ kind.title }}
                    </v-btn>
                  </v-btn-toggle>
                  <p class="b-product-location-rule-dialog__hint">
                    {{ $t(`product_location_restrictions.rules.${draft.kind}_hint`) }}
                  </p>
                </div>

                <v-autocomplete
                  v-if="draft.kind === 'state'"
                  v-model="draft.value"
                  :items="states(draft.country)"
                  :label="$t('product_location_restrictions.rules.state')"
                  class="sd-modern-underlined-field"
                  hide-details
                  variant="underlined"
                />
                <div v-else-if="draft.kind !== 'country'" class="b-product-location-rule-dialog__values">
                  <v-text-field
                    v-model="draft.value"
                    :label="$t(`product_location_restrictions.rules.${draft.kind === 'range' ? 'range_start' : draft.kind}`)"
                    :maxlength="valueLength"
                    :inputmode="draft.country === 'US' || draft.kind === 'range' ? 'numeric' : 'text'"
                    :placeholder="draft.country === 'US' ? '08001' : undefined"
                    :suffix="draft.kind === 'prefix' ? '*' : undefined"
                    autocomplete="off"
                    class="sd-modern-underlined-field b-product-location-rule-dialog__code"
                    hide-details
                    persistent-placeholder
                    variant="underlined"
                  />
                  <v-text-field
                    v-if="draft.kind === 'range'"
                    v-model="draft.end"
                    :label="$t('product_location_restrictions.rules.range_end')"
                    :maxlength="valueLength"
                    :placeholder="draft.country === 'US' ? '08099' : undefined"
                    autocomplete="off"
                    class="sd-modern-underlined-field b-product-location-rule-dialog__code"
                    hide-details
                    inputmode="numeric"
                    persistent-placeholder
                    variant="underlined"
                  />
                </div>

                <p v-if="attempted && validationError" class="b-product-location-rule-dialog__error" role="alert">
                  <v-icon size="18" aria-hidden="true">error_outline</v-icon>
                  {{ $t(`product_location_restrictions.rules.${validationError}`) }}
                </p>
              </div>
            </li>
          </ol>

          <!-- What the rule means for buyers, in one sentence, before it is applied. -->
          <div
            class="b-product-location-rule-dialog__preview"
            :class="preview && `b-product-location-rule-dialog__preview--${draft.effect}`"
            role="status"
            aria-live="polite"
          >
            <v-icon size="20" aria-hidden="true">{{
              !preview ? "travel_explore" : draft.effect === "include" ? "task_alt" : "block"
            }}</v-icon>
            <div>
              <p class="sd-modern-eyebrow">{{ $t("product_location_restrictions.rules.preview_title") }}</p>
              <template v-if="preview">
                <strong>{{ preview.text }}</strong>
                <span>{{ preview.note }}</span>
              </template>
              <span v-else>{{ $t("product_location_restrictions.rules.preview_empty") }}</span>
            </div>
          </div>
        </v-card-text>

        <footer class="b-product-location-rule-dialog__actions">
          <v-btn class="sd-modern-button sd-modern-button--form" type="button" variant="text" @click="dialog = false">
            {{ $t("global.actions.cancel") }}
          </v-btn>
          <v-btn
            :disabled="disabled"
            :prepend-icon="editingIndex < 0 ? 'add' : 'save'"
            class="sd-modern-button sd-modern-button--form sd-modern-button--primary"
            color="primary"
            type="submit"
            variant="flat"
          >
            {{ $t(`product_location_restrictions.rules.${editingIndex < 0 ? "add" : "update"}`) }}
          </v-btn>
        </footer>
      </v-card>
    </v-dialog>
  </section>
</template>

<script lang="ts">
import type { PropType } from "vue";
import SCountrySelect from "../../../../../ui/country/select/SCountrySelect.vue";
import USmartSelect from "../../../../../ui/smart/select/USmartSelect.vue";

type LocationRule = {
  effect: string;
  country: string;
  kind: string;
  value?: string;
  end?: string;
};

const ruleLimit = 500;
// Postal codes stay left-to-right inside translated (also RTL) sentences.
const isolate = (value?: string) => `⁦${value ?? ""}⁩`;

export default {
  name: "BProductLocationRules",
  components: { SCountrySelect, USmartSelect },
  emits: ["update:modelValue"],
  props: {
    modelValue: { type: Array as PropType<LocationRule[]>, required: true },
    countries: { type: Array, default: null },
    /** The product also has individual postal codes, which count as inclusions. */
    exactCodes: Boolean,
    disabled: Boolean,
  },
  data: () => ({
    ruleLimit,
    dialog: false,
    ruleTrigger: null as HTMLElement | null,
    showExamples: false,
    editingIndex: -1,
    attempted: false,
    draft: { effect: "include", country: "", kind: "country", value: "", end: "" },
    effectOptions: ["include", "exclude"].map((value) => ({
      value,
      // USmartSelect translates these keys itself.
      title: `product_location_restrictions.rules.${value}`,
      description: `product_location_restrictions.rules.${value}_description`,
      icon: value === "include" ? "task_alt" : "block",
    })),
    examples: [
      { kind: "state", lines: [{ effect: "include", text: "US" }, { effect: "exclude", text: "US · WA" }] },
      {
        kind: "range",
        lines: [
          { effect: "include", text: "US · 08001–08099" },
          { effect: "exclude", text: "US · 08050–08059" },
        ],
      },
      { kind: "prefix", lines: [{ effect: "include", text: "US · 08*" }] },
    ],
  }),
  computed: {
    dialogTitle() {
      return this.$t(`product_location_restrictions.rules.${this.editingIndex < 0 ? "add" : "edit"}`);
    },
    groups() {
      return ["include", "exclude"]
        .map((effect) => ({
          effect,
          items: this.modelValue
            .map((rule, index) => ({ rule, index }))
            .filter(({ rule }) => rule.effect === effect),
        }))
        .filter((group) => group.items.length);
    },
    kinds() {
      const kinds = ["country"];
      if (this.states(this.draft.country).length) kinds.push("state");
      return [...kinds, "postal", "range", "prefix"].map((value) => ({
        title: this.$t(`product_location_restrictions.rules.areas.${value}`),
        value,
      }));
    },
    valueLength() {
      return this.draft.country === "US" ? 5 : 32;
    },
    validationError() {
      const { country, kind, value, end } = this.draft;
      if (!country) return "error_country";
      if (kind === "country") return null;
      if (kind === "state") {
        return this.states(country).some((item) => item.value === value) ? null : "error_state";
      }

      const start = value.trim();
      const finish = end.trim();
      if (kind === "range") {
        const digits = country === "US" ? /^\d{5}$/ : /^\d{1,32}$/;
        return digits.test(start) && digits.test(finish) && start.length === finish.length && start <= finish
          ? null : country === "US" ? "error_us_range" : "error_range";
      }
      if (country === "US") {
        const digits = kind === "prefix" ? /^\d{1,5}$/ : /^\d{5}$/;
        return digits.test(start) ? null : kind === "prefix" ? "error_us_prefix" : "error_us_postal";
      }
      return /^[A-Z0-9][A-Z0-9 -]{0,31}$/i.test(start) ? null : "error_postal";
    },
    // Mirrors Product::isAvailableForLocation: exclusions win; any inclusion (or exact code) limits sales to matches.
    preview() {
      if (this.validationError) return null;
      const { effect } = this.draft;
      const otherIncludes =
        this.exactCodes ||
        this.modelValue.some((rule, index) => index !== this.editingIndex && rule.effect === "include");
      const note =
        effect === "include"
          ? otherIncludes ? "preview_more_include" : "preview_first_include"
          : otherIncludes ? "preview_exclude_wins" : "preview_exclude_only";
      return {
        text: this.$t(`product_location_restrictions.rules.preview_${effect}`, {
          place: this.placeText(this.draft),
        }),
        note: this.$t(`product_location_restrictions.rules.${note}`),
      };
    },
  },
  methods: {
    states(country) {
      // SCountrySelect loads the same country records used by the address picker.
      const states = this.$store.getters.getCountries?.find((item) => item.alpha2 === country)?.states;
      return Array.isArray(states) ? states.map(({ code, name }) => ({ title: name, value: code })) : [];
    },
    stateName(rule) {
      return this.states(rule.country).find((state) => state.value === rule.value)?.title || rule.value;
    },
    // Row detail under the country name.
    areaText(rule) {
      if (rule.kind === "country") return this.$t("product_location_restrictions.rules.country");
      if (rule.kind === "state") return this.stateName(rule);
      return this.$t(`product_location_restrictions.rules.row_${rule.kind}`, {
        value: isolate(rule.value),
        end: isolate(rule.end),
      });
    },
    // The place inside the preview sentence.
    placeText(rule) {
      const country = this.getCountryName(rule.country);
      if (rule.kind === "country") return country;
      if (rule.kind === "state")
        return this.$t("product_location_restrictions.rules.place_state", { state: this.stateName(rule), country });
      return this.$t(`product_location_restrictions.rules.place_${rule.kind}`, {
        value: isolate(rule.value.trim()),
        end: isolate(rule.end?.trim()),
        country,
      });
    },
    editRule(index = -1, trigger: HTMLElement | null = null) {
      const rule = this.modelValue[index];
      this.ruleTrigger = trigger;
      this.editingIndex = index;
      this.attempted = false;
      this.draft = { effect: "include", country: "", kind: "country", value: "", end: "", ...rule };
      this.dialog = true;
    },
    removeRule(index) {
      this.$emit("update:modelValue", this.modelValue.filter((_, position) => position !== index));
    },
    returnFocus() {
      // The opener is gone when its group emptied or the list replaced the first-rule button.
      if (this.ruleTrigger?.isConnected) this.ruleTrigger.focus();
      else this.$el?.querySelector?.(".b-product-location-rules__add, .b-product-location-rules__empty .v-btn")?.focus();
      this.ruleTrigger = null;
    },
    changeCountry(country) {
      this.draft.country = country || "";
      if (this.draft.kind === "state") this.draft.kind = "country";
      this.clearValues();
    },
    clearValues() {
      this.draft.value = "";
      this.draft.end = "";
      this.attempted = false;
    },
    applyRule() {
      this.attempted = true;
      if (this.disabled || this.validationError) return;
      const { effect, country, kind, value, end } = this.draft;
      const rule: LocationRule = { effect, country, kind };
      if (kind !== "country") rule.value = value.trim();
      if (kind === "range") rule.end = end.trim();

      const rules = [...this.modelValue];
      if (this.editingIndex < 0) {
        if (rules.length >= ruleLimit) return;
        rules.push(rule);
      } else {
        rules.splice(this.editingIndex, 1, rule);
      }
      this.$emit("update:modelValue", rules);
      this.dialog = false;
    },
  },
};
</script>

<style scoped lang="scss">
.b-product-location-rules {
  &__head {
    display: flex;
    align-items: center;
    gap: 4px;
    min-height: 32px;

    h3 {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
      line-height: 22px;
    }
  }

  &__add {
    margin-inline-start: auto;
  }

  &__subtitle {
    margin: 2px 0 0;
    color: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), 0.66));
    font-size: 13px;
    line-height: 20px;
  }

  &__empty {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-block-start: 14px;
    padding: 16px;
    border: 1px dashed var(--sd-modern-border, rgba(var(--v-theme-on-surface), 0.14));
    border-radius: 12px;

    > .v-icon {
      flex: 0 0 auto;
      color: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), 0.66));
    }

    > div {
      flex: 1;
      min-width: 0;
    }

    strong {
      display: block;
      font-size: 14px;
      font-weight: 500;
      line-height: 20px;
    }

    p {
      margin: 2px 0 0;
      color: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), 0.66));
      font-size: 13px;
      line-height: 20px;
    }
  }

  &__empty-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  &__group {
    margin-block-start: 18px;
  }

  &__caption {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;

    span {
      letter-spacing: 0;
    }
  }

  &__mark--include {
    color: rgb(var(--v-theme-success));
  }

  &__mark--exclude {
    color: rgb(var(--v-theme-error));
  }

  &__list {
    list-style: none;
    margin: 6px 0 0;
    padding: 0;

    li {
      display: flex;
      align-items: center;
      gap: 10px;
      min-block-size: 52px;
      padding: 6px 12px;
      border-block-end: 1px solid var(--sd-modern-border, rgba(var(--v-theme-on-surface), 0.09));

      > .v-btn + .v-btn {
        margin-inline-start: 2px;
      }
    }
  }

  &__place {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-inline-size: 0;
    overflow-wrap: anywhere;

    strong {
      font-size: 14px;
      font-weight: 500;
      line-height: 20px;
    }

    span {
      color: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), 0.66));
      font-size: 13px;
      line-height: 19px;
    }
  }

  &__examples {
    container-type: inline-size;
    margin-block-start: 10px;

    summary {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      min-block-size: 44px;
      color: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), 0.66));
      font-size: 13px;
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
    }

    &[open] .b-product-location-rules__chevron {
      rotate: 180deg;
    }
  }

  &__chevron {
    transition: rotate 0.2s ease;
  }

  &__stage {
    display: grid;
    gap: 8px;
  }

  &__story {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 24px minmax(0, 1.6fr);
    align-items: center;
    gap: 12px;
  }

  &__sample,
  &__result {
    padding: 12px;
    background: rgb(var(--v-theme-surface));
    border: 1px solid rgba(var(--v-theme-on-surface), 0.14);
    font-size: 13px;
    line-height: 20px;
    overflow-wrap: anywhere;
  }

  &__sample {
    display: grid;
    gap: 4px;
    border-radius: 18px;
    animation: location-example-enter 500ms ease-out both;
  }

  &__arrow {
    width: 20px;
    height: 20px;
    stroke: rgb(var(--sd-modern-illustration-accent-rgb, 147, 66, 193));
    fill: none;
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-linejoin: round;
    animation: location-example-enter 420ms ease-out 620ms both;
  }

  &__result {
    border-radius: 14px;
    animation: location-example-enter 560ms ease-out 1150ms both;
  }
}

// Keep the include/exclude hues inside the dashboard's inverted (Smart invert) content window.
.smart-invert .s--card-window-content .b-product-location-rules__mark--include,
.smart-invert .s--card-window-content .b-product-location-rules__mark--exclude {
  filter: invert(1);
}

// The app marks RTL only on .v-application, so :dir(rtl) never matches here.
.v-locale--is-rtl .b-product-location-rules__arrow {
  scale: -1 1;
}

@keyframes location-example-enter {
  from { opacity: 0; translate: 0 4px; }
  to { opacity: 1; translate: 0; }
}

@container (max-width: 430px) {
  .b-product-location-rules {
    &__stage { gap: 24px; }
    &__story { grid-template-columns: minmax(0, 1fr); gap: 6px; }
  }
  .b-product-location-rules__arrow,
  .v-locale--is-rtl .b-product-location-rules__arrow { justify-self: center; rotate: 90deg; scale: none; }
}

@media (max-width: 599px) {
  .b-product-location-rules__empty {
    flex-wrap: wrap;
  }

  .b-product-location-rules__empty-actions {
    flex: 1 1 100%;

    > .v-btn,
    > :slotted(.v-btn) {
      flex: 1 1 auto;
      min-height: 44px;
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .b-product-location-rules {
    &__sample, &__arrow, &__result { animation: none; }
    &__chevron { transition: none; }
  }
}

// ━━━ Rule dialog (teleported; scoped attributes still apply) ━━━
.b-product-location-rule-dialog.v-card {
  padding: 0;
  border-radius: 18px;

  .b-product-location-rule-dialog__header {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 22px 24px 18px;
    border-block-end: 1px solid var(--sd-modern-border);

    > .v-icon {
      margin-block-start: 2px;
      color: var(--sd-modern-muted);
    }

    > div {
      flex: 1;
      min-width: 0;
    }

    h2 {
      margin: 0 0 2px;
      font-size: 18px;
      font-weight: 600;
      line-height: 25px;
    }

    p {
      margin: 0;
      color: var(--sd-modern-muted);
      font-size: 13px;
      line-height: 20px;
    }
  }

  .b-product-location-rule-dialog__close {
    --sd-modern-icon-button-size: 32px;
  }

  .b-product-location-rule-dialog__body {
    font-size: 14px;
    line-height: 21px;
  }

  .sd-modern-step__title {
    font-size: 15px;
  }

  .sd-modern-step__body {
    padding-block-start: 6px;
  }

  .b-product-location-rule-dialog__fields {
    display: grid;
    gap: 18px;
  }

  .sd-modern-label {
    margin: 0 0 6px;
  }

  .b-product-location-rule-dialog__hint {
    margin: 8px 0 0;
    color: var(--sd-modern-muted);
    font-size: 13px;
    line-height: 20px;
  }

  .b-product-location-rule-dialog__values {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(160px, 100%), 1fr));
    gap: 16px;
  }

  .b-product-location-rule-dialog__code :deep(input) {
    direction: ltr;
  }

  .b-product-location-rule-dialog__error {
    display: flex;
    align-items: flex-start;
    gap: 6px;
    margin: 0;
    font-size: 13px;
    line-height: 20px;

    .v-icon {
      color: rgb(var(--v-theme-error));
    }
  }

  // Neutral surface; only the small icon carries the include/exclude colour.
  .b-product-location-rule-dialog__preview {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    margin-block-start: 24px;
    padding: 14px 16px;
    border-radius: 12px;
    background: var(--sd-modern-inset);
    border: 1px solid var(--sd-modern-border);

    > .v-icon {
      flex: 0 0 auto;
      margin-block-start: 1px;
      color: var(--sd-modern-muted);
    }

    > div {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
      font-size: 13px;
      line-height: 20px;
      overflow-wrap: anywhere;
    }

    .sd-modern-eyebrow {
      font-size: 11px;
    }

    strong {
      font-size: 14px;
      font-weight: 500;
      line-height: 21px;
    }

    span {
      color: var(--sd-modern-muted);
    }
  }

  .b-product-location-rule-dialog__preview--include > .v-icon {
    color: rgb(var(--v-theme-success));
  }

  .b-product-location-rule-dialog__preview--exclude > .v-icon {
    color: rgb(var(--v-theme-error));
  }

  .b-product-location-rule-dialog__actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
    padding: 14px 24px;
    border-block-start: 1px solid var(--sd-modern-border);
  }

  @media (max-width: 599px) {
    .b-product-location-rule-dialog__header {
      padding: 18px 16px 16px;
    }

    .b-product-location-rule-dialog__close {
      --sd-modern-icon-button-size: 44px;
    }

    .b-product-location-rule-dialog__actions {
      padding: 12px 16px;

      > .v-btn {
        flex: 1 1 auto;
        min-height: 44px;
      }
    }
  }
}
</style>
