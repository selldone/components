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
            icon
            variant="text"
          >
            <b-product-location-icon :size="17" name="info" />
          </v-btn>
        </template>
        {{ $t("product_location_restrictions.rules.priority") }}
      </v-tooltip>
      <v-btn
        v-if="modelValue.length"
        :disabled="disabled || modelValue.length >= ruleLimit"
        class="sd-modern-button sd-modern-button--small b-product-location-rules__add"
        color="primary"
        variant="text"
        @click="editRule(-1, $event.currentTarget)"
      >
        <template #prepend><b-product-location-icon :size="16" name="add" /></template>
        {{ $t("product_location_restrictions.rules.add") }}
      </v-btn>
    </div>
    <p class="b-product-location-rules__subtitle">
      {{ $t("product_location_restrictions.rules.subtitle") }}
    </p>

    <!-- No rules: one clear way in. -->
    <div v-if="!modelValue.length" class="b-product-location-rules__empty">
      <b-product-location-icon :size="22" name="pin" />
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
          variant="flat"
          @click="editRule(-1, $event.currentTarget)"
        >
          <template #prepend><b-product-location-icon :size="17" name="add" /></template>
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
        <b-product-location-icon
          :class="`b-product-location-rules__mark--${group.effect}`"
          :name="effectIcons[group.effect]"
          :size="16"
        />
        {{ $t(`product_location_restrictions.rules.group_${group.effect}`) }}
        <span>· {{ group.items.length }}</span>
      </p>
      <ul class="b-product-location-rules__list">
        <li v-for="{ rule, index } in group.items" :key="index">
          <flag :iso="rule.country" :squared="false" />
          <div class="b-product-location-rules__place">
            <strong>{{ getCountryName(rule.country) }}</strong>
            <span>{{ areaText(rule) }}</span>
            <p v-if="rule.message" class="b-product-location-rules__message">
              <b-product-location-icon :size="15" name="chat" />
              <span class="d-sr-only">{{ $t("product_location_restrictions.rules.message.seen") }}</span>
              <bdi>{{ rule.message }}</bdi>
            </p>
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
            <b-product-location-icon :size="17" name="edit" />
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
            <b-product-location-icon :size="17" name="close" />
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
        <b-product-location-icon :size="17" class="b-product-location-rules__chevron" name="down" />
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
    <v-dialog
      v-model="dialog"
      :aria-label="dialogTitle"
      content-class="b-product-location-rule-overlay"
      max-width="620"
      scrollable
      @after-enter="showArea"
      @after-leave="returnFocus"
    >
      <v-card
        tag="form"
        class="b-product-location-rule-dialog sd-modern-widget text-start"
        :theme="USER()?.preferences?.dark ? 'dark' : 'light'"
        @submit.prevent="applyRule"
      >
        <header class="b-product-location-rule-dialog__header">
          <b-product-location-icon :size="22" name="pin" />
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
            <b-product-location-icon :size="17" name="close" />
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
                <div
                  :aria-label="$t('product_location_restrictions.rules.step_effect')"
                  class="b-product-location-rule-dialog__effects"
                  role="radiogroup"
                >
                  <label
                    v-for="(icon, effect) in effectIcons"
                    :key="effect"
                    :class="{ 'b-product-location-rule-dialog__effect--selected': draft.effect === effect }"
                    class="b-product-location-rule-dialog__effect"
                  >
                    <input v-model="draft.effect" :value="effect" class="d-sr-only" name="location-rule-effect" type="radio" />
                    <b-product-location-icon :class="`b-product-location-rules__mark--${effect}`" :name="icon" />
                    <span>
                      <strong>{{ $t(`product_location_restrictions.rules.${effect}`) }}</strong>
                      <span>{{ $t(`product_location_restrictions.rules.${effect}_description`) }}</span>
                    </span>
                  </label>
                </div>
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
                  :menu-icon="menuIcon"
                  class="sd-modern-underlined-field"
                  hide-details
                  item-value="alpha2"
                  @update:model-value="changeCountry"
                />

                <div ref="area">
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
                  <p v-if="['postal', 'range', 'prefix'].includes(draft.kind)" class="b-product-location-rule-dialog__hint">
                    {{ $t(`product_location_restrictions.rules.${draft.kind}_hint`) }}
                  </p>
                </div>

                <v-autocomplete
                  v-if="draft.kind === 'state'"
                  v-model="draft.value"
                  :items="states(draft.country)"
                  :label="$t('product_location_restrictions.rules.state')"
                  :menu-icon="menuIcon"
                  :menu-props="{ contentClass: 'text-start' }"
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

            <li class="sd-modern-step">
              <span class="sd-modern-step__number" aria-hidden="true">3</span>
              <h3 class="sd-modern-step__title">
                {{ $t("product_location_restrictions.rules.message.title") }}
                <span>· {{ $t("global.commons.optional") }}</span>
              </h3>
              <div class="sd-modern-step__body">
                <v-textarea
                  :model-value="draft.message"
                  :label="$t('product_location_restrictions.rules.message.label')"
                  :maxlength="messageLimit"
                  :placeholder="$t('product_location_restrictions.rules.message.standard')"
                  aria-describedby="b-product-location-rule-message-hint"
                  auto-grow
                  class="sd-modern-underlined-field b-product-location-rule-dialog__message"
                  dir="auto"
                  hide-details
                  no-resize
                  persistent-placeholder
                  rows="1"
                  variant="underlined"
                  @update:model-value="setMessage"
                />
                <div class="b-product-location-rule-dialog__message-foot">
                  <span id="b-product-location-rule-message-hint">{{
                    $t(`product_location_restrictions.rules.message.${draft.effect}_hint`)
                  }}</span>
                  <bdi dir="ltr">{{ draft.message.length }} / {{ messageLimit }}</bdi>
                </div>
                <p v-if="attempted && !messageIsPlain" class="b-product-location-rule-dialog__error" role="alert">
                  <v-icon size="18" aria-hidden="true">error_outline</v-icon>
                  {{ $t("product_location_restrictions.rules.message.error") }}
                </p>
              </div>
            </li>
          </ol>

          <!-- What the rule means for buyers, in one sentence, before it is applied. -->
          <div class="b-product-location-rule-dialog__outcome">
            <div class="b-product-location-rule-dialog__preview" role="status" aria-live="polite">
              <b-product-location-icon
                :class="`b-product-location-rules__mark--${draft.effect}`"
                :name="effectIcons[draft.effect]"
              />
              <div>
                <p class="sd-modern-eyebrow">{{ $t("product_location_restrictions.rules.preview_title") }}</p>
                <template v-if="preview">
                  <strong>{{ preview.text }}</strong>
                  <span>{{ preview.note }}</span>
                </template>
                <span v-else>{{ $t("product_location_restrictions.rules.preview_empty") }}</span>
              </div>
            </div>
            <div class="b-product-location-rule-dialog__preview b-product-location-rule-dialog__preview--buyer">
              <b-product-location-icon name="scan" />
              <div>
                <p class="sd-modern-eyebrow">{{ $t("product_location_restrictions.checks.rule.title") }}</p>
                <strong>{{ $t(`product_location_restrictions.checks.rule.${checkedAt}`) }}</strong>
                <span>{{ $t(`product_location_restrictions.checks.rule.${checkedAt}_note`) }}</span>
              </div>
            </div>
            <div class="b-product-location-rule-dialog__preview b-product-location-rule-dialog__preview--buyer">
              <b-product-location-icon name="chat" />
              <div>
                <p class="sd-modern-eyebrow">{{ $t("product_location_restrictions.rules.message.seen") }}</p>
                <strong
                  ><bdi>{{ draft.message.trim() || $t("product_location_restrictions.rules.message.standard") }}</bdi></strong
                >
                <span>{{ $t(`product_location_restrictions.rules.message.${messageSeen}`) }}</span>
              </div>
            </div>
          </div>
        </v-card-text>

        <footer class="b-product-location-rule-dialog__actions">
          <v-btn class="sd-modern-button sd-modern-button--form" type="button" variant="text" @click="dialog = false">
            {{ $t("global.actions.cancel") }}
          </v-btn>
          <v-btn
            :disabled="disabled"
            class="sd-modern-button sd-modern-button--form sd-modern-button--primary"
            color="primary"
            type="submit"
            variant="flat"
          >
            <template #prepend><b-product-location-icon :name="editingIndex < 0 ? 'add' : 'done'" :size="17" /></template>
            {{ $t(`product_location_restrictions.rules.${editingIndex < 0 ? "add" : "update"}`) }}
          </v-btn>
        </footer>
      </v-card>
    </v-dialog>
  </section>
</template>

<script lang="ts">
import { h, type PropType } from "vue";
import SCountrySelect from "../../../../../ui/country/select/SCountrySelect.vue";
import { CountriesResourceHelper } from "../../../../../utils/country/CountriesResourceHelper.ts";
import BProductLocationIcon from "./BProductLocationIcon.vue";

type LocationRule = {
  effect: string;
  country: string;
  kind: string;
  value?: string;
  end?: string;
  message?: string | null;
};

const ruleLimit = 500;
const messageLimit = 300; // AdvancedProductLocationRule::MAX_MESSAGE_LENGTH
// Postal codes stay left-to-right inside translated (also RTL) sentences.
const effectIcons = { include: "check", exclude: "block" };
// The select fields' chevron, drawn with the tab's own icon set.
const menuIcon = () => h(BProductLocationIcon, { name: "down", size: 17 });
const isolate = (value?: string) => `⁦${value ?? ""}⁩`;

export default {
  name: "BProductLocationRules",
  components: { SCountrySelect, BProductLocationIcon },
  emits: ["update:modelValue"],
  props: {
    modelValue: { type: Array as PropType<LocationRule[]>, required: true },
    countries: { type: Array, default: null },
    /** The product also has individual postal codes, which count as inclusions. */
    exactCodes: Boolean,
    /** Which address the checkout compares with the rules: file, virtual, physical or service. */
    checkKind: { type: String, default: "service" },
    disabled: Boolean,
  },
  data: () => ({
    ruleLimit,
    messageLimit,
    effectIcons,
    menuIcon,
    dialog: false,
    ruleTrigger: null as HTMLElement | null,
    showExamples: false,
    editingIndex: -1,
    attempted: false,
    draft: { effect: "include", country: "", kind: "country", value: "", end: "", message: "" },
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
  created() {
    // Saved rules keep only the state code; the country list holds the names.
    if (!this.$store.getters.getCountries?.length) CountriesResourceHelper.FetchCountries(this);
  },
  computed: {
    dialogTitle() {
      return this.$t(`product_location_restrictions.rules.${this.editingIndex < 0 ? "add" : "edit"}`);
    },
    checkedAt() {
      return ["file", "virtual"].includes(this.checkKind) ? "digital" : this.checkKind;
    },
    /** Who meets the text, and where. */
    messageSeen() {
      if (!this.draft.message.trim()) return "seen_standard";
      if (this.draft.effect === "include") return "seen_include";
      return this.checkedAt === "digital" ? "seen_digital" : "seen_cart";
    },
    messageIsPlain() {
      return !/[<>]/.test(this.draft.message);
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
      this.draft = { effect: "include", country: "", kind: "country", value: "", end: "", ...rule, message: rule?.message || "" };
      this.dialog = true;
    },
    removeRule(index) {
      this.$emit("update:modelValue", this.modelValue.filter((_, position) => position !== index));
    },
    /** On a phone the areas share one scrolling row, so a saved choice may start out of view. */
    showArea() {
      this.$refs.area?.querySelector(".v-btn--active")?.scrollIntoView({ block: "nearest", inline: "nearest" });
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
    setMessage(text) {
      this.draft.message = (text || "").replace(/\p{Cc}+/gu, " "); // One line: buyers see it inside a sentence.
    },
    clearValues() {
      this.draft.value = "";
      this.draft.end = "";
      this.attempted = false;
    },
    applyRule() {
      this.attempted = true;
      if (this.disabled || this.validationError || !this.messageIsPlain) return;
      const { effect, country, kind, value, end } = this.draft;
      const message = this.draft.message.trim();
      const rule: LocationRule = { effect, country, kind, ...(message && { message }) };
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
  --rules-line: rgba(var(--v-theme-on-surface), 0.16);
  --rules-link: rgb(var(--v-theme-primary));

  // Quiet row and info actions: the icon alone, on its own hover surface.
  .sd-modern-icon-button.v-btn {
    --sd-modern-icon-button-size: 32px;
    border: 0;
    color: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), 0.66));
    background: transparent;
  }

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

  // The label ends on the text edge; only its hover surface reaches past it.
  &__add.sd-modern-button {
    gap: 0;
    margin-inline: auto -10px;
    padding-inline: 10px !important;
    color: var(--rules-link) !important; // Over the legacy .text-primary blue.
    font-size: 13px;

    :deep(.v-btn__prepend) {
      margin-inline: 0 6px;
    }

    @media (min-width: 600px) and (pointer: fine) {
      min-height: 32px;
      height: 32px;
    }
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
    border: 1px dashed var(--rules-line);
    border-radius: 12px;

    > svg {
      color: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), 0.66));
    }

    > svg + div {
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

    > .v-btn {
      gap: 0;
      border-radius: 10px;
    }

    > .v-btn :deep(.v-btn__prepend) {
      margin-inline: 0 7px;
    }
  }

  &__group {
    margin-block-start: 18px;
  }

  &__caption {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    font-weight: 400;
    line-height: 16px;
    letter-spacing: 0.65px;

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
      min-block-size: 65px;
      padding: 8px 12px;
      border-block-end: 1px solid var(--sd-modern-border, rgba(var(--v-theme-on-surface), 0.09));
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

    > span {
      color: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), 0.66));
      font-size: 13px;
      line-height: 19px;
    }
  }

  // What buyers read instead of the standard text.
  &__message {
    display: flex;
    align-items: flex-start;
    gap: 6px;
    margin: 4px 0 0;
    font-size: 13px;
    line-height: 19px;

    svg {
      margin-block-start: 2px;
      color: var(--rules-link);
    }

    bdi {
      min-inline-size: 0;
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
    border: 1px solid var(--rules-line);
    border-radius: 12px;
    font-size: 13px;
    line-height: 20px;
    overflow-wrap: anywhere;
  }

  &__sample {
    display: grid;
    gap: 4px;
    animation: location-example-enter 500ms ease-out both;
  }

  &__arrow {
    width: 20px;
    height: 20px;
    stroke: var(--rules-link);
    fill: none;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
    animation: location-example-enter 420ms ease-out 620ms both;
  }

  &__result {
    animation: location-example-enter 560ms ease-out 1150ms both;
  }
}

// Keep the include/exclude hues inside the dashboard's inverted (Smart invert) content window.
.smart-invert .s--card-window-content .b-product-location-rules__mark--include,
.smart-invert .s--card-window-content .b-product-location-rules__mark--exclude,
.smart-invert .s--card-window-content .b-product-location-rules__arrow {
  filter: invert(1);
}

// Links and thin arrows need a lighter blue on dark surfaces.
.v-theme--dark .b-product-location-rules {
  --rules-link: color-mix(in srgb, rgb(var(--v-theme-primary)) 60%, rgb(var(--v-theme-on-surface)));
}

.smart-invert .s--card-window-content .b-product-location-rules__arrow {
  stroke: color-mix(in srgb, rgb(var(--v-theme-primary)) 60%, rgb(var(--v-theme-surface)));
}

// `dir="auto"` follows the typed text; the field itself stays on the page's side.
.v-locale--is-rtl .b-product-location-rule-dialog__message :deep(textarea) {
  text-align: right;
}

.v-locale--is-rtl .b-product-location-rules__caption,
.v-locale--is-rtl .b-product-location-rule-dialog .sd-modern-eyebrow {
  letter-spacing: normal;
  text-transform: none;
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

@media (max-width: 599px), (pointer: coarse) {
  .b-product-location-rules .sd-modern-icon-button.v-btn {
    --sd-modern-icon-button-size: 44px;
  }
}

@media (max-width: 599px) {
  .b-product-location-rules__list li {
    padding-inline: 0;
  }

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

  .b-product-location-rule-dialog__effect { transition: none !important; }
}

// ━━━ Rule dialog (teleported; scoped attributes still apply) ━━━
.b-product-location-rule-dialog.v-card {
  --rule-accent: rgb(var(--v-theme-primary));
  --rule-accent-soft: color-mix(in srgb, rgb(var(--v-theme-primary)) 7%, rgb(var(--v-theme-surface)));
  --rule-line: rgba(var(--v-theme-on-surface), 0.16);
  padding: 0;
  border: 0;
  border-radius: 18px;

  &.v-theme--dark {
    --rule-accent: color-mix(in srgb, rgb(var(--v-theme-primary)) 60%, rgb(var(--v-theme-on-surface)));
    --rule-accent-soft: color-mix(in srgb, rgb(var(--v-theme-primary)) 26%, rgb(var(--v-theme-surface)));
  }

  .b-product-location-rule-dialog__header {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 22px 24px 18px;
    border-block-end: 1px solid var(--sd-modern-border);

    > svg {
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

  .b-product-location-rule-dialog__close.v-btn {
    --sd-modern-icon-button-size: 32px;
    border: 0;
    color: var(--sd-modern-muted);
    background: transparent;
  }

  .b-product-location-rule-dialog__body {
    padding: 20px 24px;
    font-size: 14px;
    line-height: 21px;
    letter-spacing: normal;
  }

  .sd-modern-step {
    grid-template-columns: 26px minmax(0, 1fr);
    gap: 8px 14px;

    + .sd-modern-step {
      padding-block-start: 0;
      border-block-start: 0;
    }
  }

  .sd-modern-step__number {
    width: 26px;
    height: 26px;
    border-color: var(--rule-line);
    font-size: 12px;
  }

  .sd-modern-step__title {
    font-size: 15px;
    line-height: 26px;

    > span {
      color: var(--sd-modern-muted);
      font-size: 13px;
      font-weight: 400;
    }
  }

  // ━━━ Step 1: two cards, each with the icon and colour of what the rule does ━━━
  .b-product-location-rule-dialog__effects {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .b-product-location-rule-dialog__effect {
    position: relative;
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 12px 14px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 12px;
    background: rgb(var(--v-theme-surface));
    cursor: pointer;
    transition: border-color 0.15s ease, background-color 0.15s ease;

    &:hover {
      border-color: var(--rule-line);
    }

    &:has(:focus-visible) {
      outline: 2px solid var(--rule-accent);
      outline-offset: 2px;
    }

    &--selected,
    &--selected:hover {
      border-color: var(--rule-accent);
      background: var(--rule-accent-soft);
    }

    strong {
      display: block;
      font-size: 14px;
      font-weight: 500;
      line-height: 20px;
    }

    span > span {
      display: block;
      color: var(--sd-modern-muted);
      font-size: 12px;
      line-height: 18px;
    }
  }

  // ━━━ Step 2: quiet underlined fields and an even area track ━━━
  .sd-modern-underlined-field {
    --sd-modern-field-height: 57px;

    :deep(.v-field:not(:hover, .v-field--focused, .v-field--error) .v-field__outline) {
      --v-field-border-opacity: 0.16;
    }

    :deep(.v-field.v-field--variant-underlined .v-field__input.v-field__input) {
      padding-block: 25px 8px;
    }

    :deep(.v-field.v-field--variant-underlined .v-field-label) {
      top: 27px;
      color: var(--sd-modern-muted);
      font-weight: 400;
      opacity: 1;
    }

    :deep(.v-field.v-field--variant-underlined .v-field-label--floating) {
      top: 15px;
    }

    // The country picker indents its flag; here it starts on the field's edge.
    :deep(.v-field.v-field--prepended) {
      --v-field-padding-start: 0px;
    }

    :deep(.v-autocomplete__selection > .m-1) {
      margin: 0 !important;
    }

    :deep(.v-select__menu-icon),
    :deep(.v-autocomplete__menu-icon) {
      margin-inline: 4px -3px; // The drawn arrow, not its box, ends on the field's edge.
      color: var(--sd-modern-muted);
      opacity: 1;
    }
  }

  .sd-modern-segmented.v-btn-toggle {
    display: flex;
    gap: 2px;
    border: 1px solid var(--sd-modern-border);

    > .v-btn {
      flex: 1 1 0;
      min-width: max-content;
      min-height: 34px;
      padding-inline: 6px;
      border-radius: 8px !important;
      font-size: 12.5px;
      font-weight: 400;
    }

    > .v-btn--active {
      font-weight: 600;
      box-shadow: 0 1px 4px rgba(var(--v-theme-on-surface), 0.16);
    }
  }

  .b-product-location-rule-dialog__fields {
    display: grid;
    gap: 18px;
  }

  .sd-modern-label {
    margin: 0 0 6px;
    color: rgb(var(--v-theme-on-surface));
    font-size: 13px;
    font-weight: 400;
    line-height: 20px;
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

  // ━━━ Step 3: the seller's own text for buyers ━━━
  .b-product-location-rule-dialog__message {
    :deep(.v-field.v-field--variant-underlined .v-field__field) {
      // Vuetify sizes the growing field from these values.
      --v-field-padding-top: 26px;
      --v-input-padding-top: 0px;
      --v-field-padding-bottom: 9px;
    }

    :deep(.v-field.v-field--variant-underlined textarea.v-field__input.v-field__input) {
      padding-block: 26px 9px;
      line-height: 21px;
      -webkit-mask-image: none;
      mask-image: none;
    }
  }

  .b-product-location-rule-dialog__message-foot {
    display: flex;
    gap: 16px;
    margin-block-start: 8px;
    color: var(--sd-modern-muted);
    font-size: 13px;
    line-height: 20px;

    span {
      flex: 1;
      min-width: 0;
      text-wrap: pretty;
    }

    bdi {
      flex: none;
    }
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

  // Neutral surface; only the small icons carry colour.
  .b-product-location-rule-dialog__outcome {
    margin-block-start: 24px;
    padding-inline: 16px;
    border-radius: 12px;
    background: var(--sd-modern-inset);
    border: 1px solid var(--sd-modern-border);
  }

  .b-product-location-rule-dialog__preview {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding-block: 14px;

    > div {
      display: flex;
      flex-direction: column;
      min-width: 0;
      font-size: 13px;
      line-height: 20px;
      overflow-wrap: anywhere;
    }

    .sd-modern-eyebrow {
      font-size: 11px;
      font-weight: 400;
      line-height: 16px;
      letter-spacing: 0.65px;
    }

    strong {
      margin-block-start: 2px;
      font-size: 14px;
      font-weight: 500;
      line-height: 21px;
    }

    span {
      color: var(--sd-modern-muted);
    }
  }

  .b-product-location-rule-dialog__preview--buyer {
    border-block-start: 1px solid var(--sd-modern-border);

    > svg {
      color: var(--rule-accent);
    }
  }

  .b-product-location-rule-dialog__actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
    padding: 14px 24px;
    border-block-start: 1px solid var(--sd-modern-border);

    > .v-btn {
      gap: 0;
      height: 40px;
      min-height: 40px;
      padding-block: 0;
      border-radius: 10px;
    }

    > .v-btn :deep(.v-btn__prepend) {
      margin-inline: 0 7px;
    }
  }

  @media (max-width: 599px), (pointer: coarse) {
    .b-product-location-rule-dialog__actions > .v-btn {
      height: 44px;
      min-height: 44px;
    }

    .b-product-location-rule-dialog__close.v-btn {
      --sd-modern-icon-button-size: 44px;
    }

    .sd-modern-segmented.v-btn-toggle > .v-btn {
      min-height: 44px;
    }
  }

  @media (max-width: 599px) {
    .b-product-location-rule-dialog__header,
    .b-product-location-rule-dialog__body {
      padding: 18px 16px 16px;
    }

    // The steps keep their number column on a phone.
    .sd-modern-step__body {
      grid-column: 2;
    }

    .b-product-location-rule-dialog__effects,
    .b-product-location-rule-dialog__fields {
      grid-template-columns: minmax(0, 1fr);
    }

    .sd-modern-segmented.v-btn-toggle {
      flex-wrap: nowrap;
      overflow-x: auto;

      > .v-btn {
        flex: 1 0 auto;
        padding-inline: 10px;
      }
    }

    .b-product-location-rule-dialog__actions {
      padding: 12px 16px;

      > .v-btn {
        flex: 1 1 auto;
      }
    }
  }
}

@media (max-width: 599px) {
  :global(.v-dialog > .b-product-location-rule-overlay.v-overlay__content) {
    width: calc(100% - 28px);
    max-width: calc(100% - 28px);
    max-height: calc(100% - 28px);
    margin: 14px;
  }
}
</style>
