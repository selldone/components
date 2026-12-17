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
  One input of the access step: the label above an outlined box, with its hint
  or error under it. A secret stays hidden until the merchant asks to see it,
  and the browser is told not to remember or autofill it. With `items` the box
  is a searchable list instead of a text input.
-->
<template>
  <div
    class="b-connect-field"
    :class="{
      'b-connect-field--code': code,
      'b-connect-field--error': !!error,
      'b-connect-field--locked': locked,
    }"
  >
    <label :for="id">{{ label }}</label>
    <div class="b-connect-field__row">
      <v-autocomplete
        v-if="items"
        :id="id"
        :model-value="modelValue"
        class="b-connect-field__box b-connect-field__select"
        :items="items"
        :placeholder="placeholder"
        :readonly="readonly || locked"
        :aria-describedby="note ? `${id}-note` : undefined"
        :menu-props="{ contentClass: 'sd-modern-select-menu rounded-lg' }"
        menu-icon=""
        variant="plain"
        density="compact"
        hide-details
        @update:model-value="$emit('update:modelValue', $event)"
      >
        <template v-if="icon" #prepend-inner>
          <connect-icon :name="icon" :size="16" />
        </template>
        <template #append-inner>
          <connect-icon :name="locked ? 'lock' : 'down'" :size="16" />
        </template>
      </v-autocomplete>
      <div v-else class="b-connect-field__box b-connect-field__text">
        <connect-icon v-if="icon" :name="icon" :size="16" />
        <input
          :id="id"
          :value="modelValue"
          :type="secret && !visible ? 'password' : type"
          :autocomplete="secret ? 'new-password' : 'off'"
          :placeholder="placeholder"
          :readonly="readonly || locked"
          :dir="code ? 'ltr' : undefined"
          :aria-invalid="error ? 'true' : undefined"
          :aria-describedby="note ? `${id}-note` : undefined"
          spellcheck="false"
          @input="$emit('update:modelValue', $event.target.value)"
        />
        <connect-icon v-if="locked" name="lock" :size="15" />
        <button
          v-else-if="secret"
          class="b-connect-field__eye"
          type="button"
          :aria-label="
            $t(
              visible
                ? 'shop_connect.onboarding.setup.hide_value'
                : 'shop_connect.onboarding.setup.show_value',
              { field: label },
            )
          "
          :aria-pressed="visible"
          @click="visible = !visible"
        >
          <connect-icon :name="visible ? 'eyeoff' : 'eye'" :size="17" />
        </button>
      </div>
      <slot name="action" />
    </div>
    <p
      v-if="note"
      :id="`${id}-note`"
      class="b-connect-field__note"
      :role="error ? 'alert' : undefined"
    >
      <connect-icon v-if="error" name="alert" :size="13" />
      <span>{{ note }}</span>
    </p>
  </div>
</template>

<script lang="ts">
import ConnectIcon from "../ConnectIcon.vue";

let fields = 0;

export default {
  name: "ConnectSetupField",
  components: { ConnectIcon },
  emits: ["update:modelValue"],
  props: {
    modelValue: { type: String, default: "" },
    label: { type: String, required: true },
    hint: { type: String, default: undefined },
    error: { type: String, default: null },
    placeholder: { type: String, default: undefined },
    type: { type: String, default: "text" },
    secret: { type: Boolean, default: false },
    /** Keys, tokens and addresses read left to right in every language. */
    code: { type: Boolean, default: false },
    readonly: { type: Boolean, default: false },
    /** A saved or accepted value: shown, grayed and not editable. */
    locked: { type: Boolean, default: false },
    /** A `ConnectIcon` name shown before the value. */
    icon: { type: String, default: null },
    /** `{ title, value }` choices: the box becomes a searchable list. */
    items: { type: Array, default: null },
  },
  data: () => ({ visible: false, id: `connect-field-${++fields}` }),
  computed: {
    note() {
      return this.error || this.hint;
    },
  },
};
</script>

<style lang="scss" scoped>
.b-connect-field {
  min-width: 0;
  > label {
    display: block;
    margin-block-end: 6px;
    font-size: 12px;
    font-weight: 500;
    line-height: 18px;
  }
  &__row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
  }
  &__box {
    flex: 1 1 220px;
    min-width: 0;
  }
  // The box: the same frame around a text input and around the list field.
  &__text,
  &__select :deep(.v-field) {
    display: flex;
    align-items: center;
    gap: 9px;
    box-sizing: border-box;
    height: 44px;
    padding-inline: 13px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 12px;
    color: var(--sd-modern-muted);
    background: rgb(var(--v-theme-surface));
    transition:
      border-color 0.15s,
      box-shadow 0.15s;
    &:hover {
      border-color: rgba(var(--v-theme-on-surface), 0.28);
    }
  }
  &__text:focus-within,
  &__select :deep(.v-field--focused) {
    border-color: rgb(var(--v-theme-primary));
    box-shadow: 0 0 0 1px rgb(var(--v-theme-primary));
  }
  &--error &__text,
  &--error &__select :deep(.v-field) {
    border-color: rgb(var(--v-theme-error));
    box-shadow: 0 0 0 1px rgb(var(--v-theme-error));
  }
  &--locked &__text,
  &--locked &__select :deep(.v-field) {
    background: var(--sd-modern-inset);
    &:hover {
      border-color: var(--sd-modern-border);
    }
  }
  input,
  &__select :deep(input) {
    flex: 1;
    min-width: 0;
    height: 22px;
    padding: 0;
    border: 0;
    outline: 0;
    color: rgb(var(--v-theme-on-surface));
    background: transparent;
    font-size: 13px;
    line-height: 20px;
    &::placeholder {
      color: var(--sd-modern-muted);
      opacity: 0.8;
    }
  }
  &--code input {
    font-family: ui-monospace, "SFMono-Regular", Consolas, monospace;
    font-size: 12.5px;
  }
  // The list field: Vuetify keeps the menu and the keyboard, the box above keeps the look.
  &__select {
    :deep(.v-field__field) {
      flex: 1;
      min-width: 0;
    }
    :deep(.v-field__input) {
      min-height: 0;
      padding: 0;
      color: rgb(var(--v-theme-on-surface));
      font-size: 13px;
      line-height: 20px;
    }
    :deep(.v-field__prepend-inner),
    :deep(.v-field__append-inner) {
      align-items: center;
      padding: 0;
    }
    :deep(.v-field__append-inner) {
      pointer-events: none;
    }
  }
  &__eye {
    display: grid;
    place-items: center;
    flex: none;
    width: 30px;
    height: 30px;
    margin-inline-end: -6px;
    padding: 0;
    border: 0;
    border-radius: 8px;
    color: var(--sd-modern-muted);
    background: transparent;
    cursor: pointer;
    &:hover {
      background: var(--sd-modern-inset);
    }
    &:focus-visible {
      outline: 2px solid rgb(var(--v-theme-primary));
      outline-offset: 1px;
    }
  }
  &__note {
    display: flex;
    align-items: flex-start;
    gap: 5px;
    margin: 5px 0 0;
    color: var(--sd-modern-muted);
    font-size: 11.5px;
    line-height: 17px;
    > svg {
      margin-block-start: 2px;
    }
  }
  // Mixed with the text color, so small red text stays readable in both themes.
  &--error &__note {
    color: color-mix(
      in srgb,
      rgb(var(--v-theme-error)) 70%,
      rgb(var(--v-theme-on-surface))
    );
  }
  @media (pointer: coarse) {
    &__eye {
      width: 40px;
      height: 40px;
    }
  }
  // 16px keeps phones from zooming into the field.
  @media (max-width: 600px) {
    input,
    &__select :deep(input) {
      font-size: 16px;
    }
  }
}
</style>
