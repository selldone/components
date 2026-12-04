<!--
  - Copyright (c) 2024. Selldone® Business OS™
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
  <v-bottom-sheet
    v-model="dialog"
    :aria-labelledby="titleId"
    max-width="100vw"
    :width="width ?? 720"
    content-class="rounded-t-xl"
    @after-leave="restoreToolbarFocus"
  >
    <template #activator="{ props }">
      <slot name="activator" :props="props">
        <u-button-circle
          ref="toolbarTrigger"
          :tooltip="triggerLabel"
          adjust-for-font-awesome
          :icon="triggerIcon"
          @click="dialog = true"
        />
      </slot>
    </template>

    <v-card class="document-sheet text-start" rounded="t-xl">
      <header class="document-sheet__header">
        <div class="document-sheet__heading">
          <b-order-processing-icon :name="headingIcon" :size="20" />
          <h2 :id="titleId">{{ title }}</h2>
        </div>
        <span class="document-sheet__order">
          <v-icon icon="shopping_bag" size="16" aria-hidden="true" />
          <span>{{ $t("global.commons.order") }} <bdi>{{ getBasketOrderCode(basket) }}</bdi></span>
        </span>
      </header>

      <div class="document-sheet__body">
        <fieldset v-if="options.length">
          <legend>{{ formatLabel }}</legend>
          <div class="document-sheet__grid">
            <label v-for="option in options" :key="option.value" class="document-sheet__option">
              <input v-model="selected" type="radio" :name="titleId + '-format'" :value="option.value" />
              <span class="document-sheet__preview">
                <slot name="preview" :format="option.value" />
              </span>
              <span class="document-sheet__description">
                <strong>{{ option.title }}</strong>
                <span>{{ option.description }}</span>
              </span>
            </label>
          </div>
        </fieldset>

        <div
          v-if="$slots.details"
          class="document-sheet__details"
          :class="{ 'document-sheet__details--standalone': $slots['standalone-preview'] }"
        >
          <span v-if="$slots['standalone-preview']" class="document-sheet__preview">
            <slot name="standalone-preview" />
          </span>
          <slot name="details" :id="titleId" />
        </div>
      </div>

      <footer class="document-sheet__actions">
        <v-btn class="sd-modern-button document-sheet__close" variant="flat" @click="dialog = false">
          {{ $t("global.actions.close") }}
        </v-btn>
        <v-btn
          class="sd-modern-button sd-modern-button--primary"
          color="primary"
          variant="flat"
          :href="href"
          target="_blank"
          rel="noopener noreferrer"
          append-icon="north_east"
        >
          {{ actionLabel }}
        </v-btn>
      </footer>
    </v-card>
  </v-bottom-sheet>
</template>

<script setup lang="ts" generic="Format extends string">
import { ref, useId } from "vue";
import BOrderProcessingIcon from "@selldone/components-vue/backoffice/order/icon/BOrderProcessingIcon.vue";

defineProps<{
  basket: object;
  title: string;
  triggerLabel: string;
  triggerIcon: string;
  headingIcon: "receipt" | "package";
  options: readonly { value: Format; title: string; description: string }[];
  formatLabel: string;
  actionLabel: string;
  href: string;
  width?: number;
}>();

const selected = defineModel<Format>({ required: true });
const dialog = ref(false);
const toolbarTrigger = ref<{ $el: HTMLElement }>();
const titleId = useId();

function restoreToolbarFocus() {
  toolbarTrigger.value?.$el.querySelector("button")?.focus({ preventScroll: true });
}
</script>

<style scoped lang="scss">
.document-sheet {
  --document-line: rgba(var(--v-theme-on-surface), .14);
  --document-muted: rgba(var(--v-theme-on-surface), .72);
  --document-preview: rgba(var(--v-theme-on-surface), .05);

  display: flex;
  flex-direction: column;
  max-block-size: min(90dvh, 640px);
  border: 1px solid var(--document-line);
  border-end-start-radius: 0;
  border-end-end-radius: 0;
  font-size: 14px;
  line-height: 1.45;

  &__header,
  &__actions {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 16px;
    padding: 16px 24px;
  }

  &__header {
    justify-content: space-between;
    border-block-end: 1px solid var(--document-line);
  }

  &__heading {
    display: flex;
    align-items: center;
    gap: 10px;

    h2 {
      margin: 0;
      font-size: 20px;
      font-weight: 650;
      line-height: 1.45;
      letter-spacing: 0;
    }
  }

  &__order {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-inline-size: 0;
    color: var(--document-muted);
    font-size: 13px;
    overflow-wrap: anywhere;
  }

  &__body {
    overflow-y: auto;
    padding: 20px 24px;
  }

  fieldset {
    min-inline-size: 0;
    margin: 0;
    padding: 0;
    border: 0;
  }

  legend {
    margin-block-end: 6px;
    padding: 0;
    font-size: 14px;
    font-weight: 650;
    line-height: 1.45;
  }

  &__grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
  }

  input[type="radio"] {
    flex: none;
    inline-size: 17px;
    block-size: 17px;
    margin: 0;
    accent-color: rgb(var(--v-theme-primary));
  }

  &__option {
    position: relative;
    display: grid;
    grid-template-rows: auto 1fr;
    gap: 10px;
    padding: 12px;
    border: 1px solid var(--document-line);
    border-radius: 14px;
    cursor: pointer;

    > input {
      position: absolute;
      inset-block-start: 20px;
      inset-inline-end: 20px;
    }
  }

  &__option:has(input:checked) {
    border-color: rgb(var(--v-theme-primary));
  }

  &__option:has(input:focus-visible) {
    outline: 2px solid rgb(var(--v-theme-primary));
    outline-offset: 2px;
  }

  &__preview {
    display: grid;
    place-items: center;
    min-inline-size: 0;
    block-size: 112px;
    border-radius: 9px;
    background: var(--document-preview);

    > :deep(svg) {
      display: block;
      inline-size: 100%;
      block-size: 100px;
    }
  }

  &__description {
    display: grid;
    align-content: start;
    gap: 3px;
    font-size: 13px;
    line-height: 1.45;
    color: var(--document-muted);

    strong {
      color: rgb(var(--v-theme-on-surface));
      font-size: 15px;
      font-weight: 650;
    }
  }

  &__details {
    margin-block-start: 16px;
  }

  &__details--standalone {
    display: grid;
    grid-template-columns: 90px minmax(0, 1fr);
    gap: 16px;
    margin-block-start: 0;
  }

  &__actions {
    justify-content: flex-end;
    border-block-start: 1px solid var(--document-line);

    .sd-modern-button {
      min-block-size: 44px;
      min-inline-size: 0;
      padding: 0 14px;
      border-radius: 8px;
      line-height: 1.45;
    }

    :deep(.v-btn__append) {
      margin-inline: 8px 0;
      .v-icon { font-size: 16px; }
    }
  }

  &__close {
    background: var(--document-preview);
    color: rgb(var(--v-theme-on-surface));
  }

  @media (max-width: 580px) {
    &__header,
    &__body,
    &__actions {
      padding-inline: 16px;
    }

    &__grid { grid-template-columns: minmax(0, 1fr); }

    &__option {
      grid-template: auto / 72px minmax(0, 1fr) 17px;
      align-items: center;

      > input {
        position: static;
        grid-column: 3;
        grid-row: 1;
      }
    }

    &__preview,
    &__preview > :deep(svg) {
      block-size: 64px;
    }
  }
}
</style>
