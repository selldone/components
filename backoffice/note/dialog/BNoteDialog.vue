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
  <!-- █████████████████████ Dialog > Team notes █████████████████████ -->
  <!-- Centered dialog on desktop; a bottom sheet with square bottom corners on phones. -->
  <component
    :is="phone ? 'v-bottom-sheet' : 'v-dialog'"
    :model-value="modelValue"
    :aria-labelledby="`${$.uid}-note-title`"
    :aria-describedby="title ? `${$.uid}-note-resource` : undefined"
    max-width="600"
    :width="phone ? '100%' : 'calc(100% - 32px)'"
    scrollable
    @update:model-value="(v) => $emit('update:modelValue', v)"
  >
    <v-card
      class="b-note-dialog text-start"
      :class="{ 'b-note-dialog--sheet': phone }"
    >
      <header class="b-note-dialog__heading">
        <v-avatar class="b-note-dialog__identity" rounded size="40">
          <v-img v-if="icon" :src="icon" />
          <v-icon v-else aria-hidden="true">sticky_note_2</v-icon>
        </v-avatar>
        <div class="b-note-dialog__heading-copy">
          <h2 :id="`${$.uid}-note-title`" class="b-note-dialog__title">
            {{ $t("notes.title") }}
            <span class="b-note-dialog__count">{{ notes?.length || 0 }}</span>
          </h2>
          <p
            v-if="title"
            :id="`${$.uid}-note-resource`"
            class="b-note-dialog__resource"
          >
            <bdi>{{ title }}</bdi>
          </p>
        </div>
        <v-btn
          class="b-note-dialog__icon-button b-note-dialog__close sd-modern-icon-button"
          :aria-label="$t('global.actions.close')"
          icon
          variant="text"
          @click="$emit('update:modelValue', false)"
        >
          <v-icon aria-hidden="true">close</v-icon>
          <v-tooltip
            class="b-note-dialog__tooltip"
            activator="parent"
            location="top"
            content-class="sd-modern-tooltip text-start"
          >
            {{ $t("global.actions.close") }}
          </v-tooltip>
        </v-btn>
      </header>

      <v-card-text class="b-note-dialog__content">
        <div v-if="$slots['pre-messages']" class="b-note-dialog__preface">
          <slot name="pre-messages"></slot>
        </div>

        <!-- ⬬⬬⬬⬬ Thread · original order, newest last ⬬⬬⬬⬬ -->
        <ol
          v-if="notes?.length"
          class="b-note-dialog__history"
          :aria-label="$t('notes.title')"
        >
          <li
            v-for="(message, i) in notes"
            :key="i"
            :aria-busy="busy_delete_message === i"
            class="b-note-dialog__note"
          >
            <v-avatar
              :size="32"
              class="b-note-dialog__avatar avatar-gradient -thin -staff"
            >
              <v-img :src="getUserAvatar(message.user_id)" />
            </v-avatar>
            <div class="b-note-dialog__author-copy">
              <span class="b-note-dialog__author">{{ message.user_name }}</span>
              <span class="b-note-dialog__date">
                {{ getFromNowString(message.date) }} ·
                {{ getLocalTimeString(message.date) }}
              </span>
            </div>
            <v-btn
              class="b-note-dialog__icon-button b-note-dialog__delete sd-modern-icon-button"
              :disabled="busy_delete_message !== null"
              :loading="busy_delete_message === i"
              :aria-label="`${$t('notes.delete_action')} · ${message.user_name}`"
              icon
              variant="text"
              @click="deleteMessage(i)"
            >
              <v-icon aria-hidden="true">delete_outline</v-icon>
              <v-tooltip
                class="b-note-dialog__tooltip"
                activator="parent"
                location="top"
                content-class="sd-modern-tooltip text-start"
              >
                {{ $t("notes.delete_action") }}
              </v-tooltip>
            </v-btn>
            <p class="b-note-dialog__body" dir="auto">{{ message.body }}</p>
          </li>
        </ol>

        <!-- ⬬⬬⬬⬬ Empty · write → pinned to the item → team sees it, the storefront does not ⬬⬬⬬⬬ -->
        <div v-else class="b-note-dialog__empty">
          <div class="b-note-dialog__stage sd-modern-illustration" aria-hidden="true">
            <svg
              class="b-note-dialog__art"
              viewBox="0 0 556 150"
              focusable="false"
            >
              <g class="na-in">
                <rect class="na-card" x="6" y="20" width="176" height="112" rx="18" />
                <circle class="na-accent" cx="28" cy="42" r="9" />
                <rect class="na-bar" x="44" y="37" width="44" height="9" rx="4.5" />
                <rect class="na-bar na-bar--soft" x="22" y="60" width="140" height="7" rx="3.5" />
                <rect class="na-bar na-bar--soft" x="22" y="74" width="104" height="7" rx="3.5" />
                <g class="na-press">
                  <rect class="na-action" x="96" y="98" width="70" height="22" rx="9" />
                  <path class="na-action-ink" d="M108 109h8M112 105v8" />
                  <rect class="na-action-fill" x="122" y="106" width="34" height="6" rx="3" />
                </g>
              </g>
              <path class="na-wire na-wire--1" d="M186 76 C 204 76, 206 76, 224 76" />
              <g>
                <rect class="na-card" x="228" y="20" width="150" height="112" rx="14" />
                <rect class="na-accent" x="244" y="36" width="40" height="40" rx="10" />
                <path class="na-symbol" d="M256 50l8-4 8 4v10l-8 4-8-4zM256 50l8 4 8-4M264 54v10" />
                <rect class="na-bar" x="294" y="40" width="68" height="8" rx="4" />
                <rect class="na-bar na-bar--soft" x="294" y="54" width="48" height="7" rx="3.5" />
                <rect class="na-bar na-bar--soft" x="244" y="90" width="118" height="7" rx="3.5" />
                <rect class="na-bar na-bar--soft" x="244" y="104" width="84" height="7" rx="3.5" />
                <g class="na-pin">
                  <rect class="na-paper" x="320" y="72" width="62" height="50" rx="8" />
                  <path class="na-paper-lines" d="M330 86h40M330 96h30M330 106h22" />
                </g>
              </g>
              <path class="na-wire na-wire--2" d="M384 76 C 400 76, 402 50, 420 50" />
              <g class="na-in na-team">
                <rect class="na-card" x="424" y="22" width="126" height="56" rx="14" />
                <circle class="na-person" cx="448" cy="50" r="12" />
                <circle class="na-person na-person--2" cx="468" cy="50" r="12" />
                <path class="na-check" d="M494 51l4 4 8-9" />
                <rect class="na-bar" x="514" y="46" width="24" height="8" rx="4" />
              </g>
              <g class="na-in na-hidden">
                <rect class="na-card na-card--dashed" x="424" y="88" width="126" height="44" rx="14" />
                <path class="na-symbol na-symbol--muted" d="M440 104l2-6h16l2 6M440 104h20v14h-20zM446 118v-6h8v6M436 96l28 28" />
                <rect class="na-bar" x="474" y="106" width="62" height="8" rx="4" />
              </g>
            </svg>
          </div>
          <h3 class="b-note-dialog__empty-title">{{ $t("notes.empty_title") }}</h3>
          <p class="b-note-dialog__empty-help">{{ $t("notes.empty_message") }}</p>
        </div>
      </v-card-text>

      <!-- ⬬⬬⬬⬬ Composer · stays visible under a long thread ⬬⬬⬬⬬ -->
      <div class="b-note-dialog__composer">
        <label :for="`${$.uid}-note-body`" class="b-note-dialog__composer-title">
          <v-avatar :size="26" class="b-note-dialog__avatar avatar-gradient -thin -user">
            <v-img :src="getUserAvatar(USER_ID())" />
          </v-avatar>
          {{ $t("notes.add_title") }}
          <span class="b-note-dialog__now">{{ $t("notes.author_now", { name: USER().name }) }}</span>
        </label>
        <v-textarea
          :id="`${$.uid}-note-body`"
          v-model="body_input"
          class="b-note-dialog__input"
          :counter="1024"
          :rows="3"
          :aria-label="$t('notes.body')"
          :placeholder="$t('notes.placeholder')"
          :hint="$t('notes.private_hint')"
          persistent-hint
          auto-grow
          persistent-counter
          density="compact"
          variant="outlined"
        >
          <template #message="{ message }">
            <span class="b-note-dialog__private"><v-icon size="15" aria-hidden="true">lock_outline</v-icon>{{ message }}</span>
          </template>
        </v-textarea>
      </div>
      <span class="b-note-dialog__announcement" role="status">
        {{
          busy_add
            ? $t("notes.adding")
            : busy_delete_message !== null
              ? $t("notes.deleting")
              : ""
        }}
      </span>

      <v-card-actions class="b-note-dialog__actions">
        <v-btn
          class="b-note-dialog__button sd-modern-button"
          variant="outlined"
          @click="$emit('update:modelValue', false)"
        >
          {{ $t("global.actions.close") }}
        </v-btn>
        <v-btn
          class="b-note-dialog__button sd-modern-button sd-modern-button--primary"
          :disabled="!body_input"
          :loading="busy_add"
          color="primary"
          variant="flat"
          @click="addNote"
        >
          <v-icon start aria-hidden="true">add</v-icon>
          {{ $t("notes.add_action") }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </component>
</template>

<script lang="ts">
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";

import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

export default {
  name: "BNoteDialog",
  mixins: [DateMixin],

  components: {},
  emits: ["update:modelValue"],
  props: {
    modelValue: {},

    addUrl: { type: Function },
    deleteUrl: { type: Function },

    icon: {},
    title: {},
    target: {},
  },

  data: () => ({
    busy_add: false,
    body_input: null,
    busy_delete_message: null,
  }),

  computed: {
    notes() {
      return this.target && this.target.note;
    },
    phone() {
      return !!this.$vuetify?.display?.xs;
    },
  },

  watch: {},

  created() {},

  methods: {
    addNote() {
      this.busy_add = true;

      axios
        .post(this.addUrl(), {
          body: this.body_input,
        })
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
          } else {
            this.body_input = null;
            this.target.note = data.note;
            NotificationService.showSuccessAlert(
              null,
              this.$t("notes.notifications.success_add"),
            );
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_add = null;
        });
    },

    deleteMessage(index) {
      this.busy_delete_message = index;
      axios
        .delete(this.deleteUrl(index))
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
          } else {
            this.target.note = data.note;
            NotificationService.showSuccessAlert(
              null,
              this.$t("notes.notifications.success_delete"),
            );
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_delete_message = null;
        });
    },
  },
};
</script>

<style lang="scss" scoped>
.b-note-dialog {
  --b-note-border: var(
    --sd-modern-border,
    rgba(var(--v-theme-on-surface), 0.09)
  );
  --b-note-muted: var(--sd-modern-muted, rgba(var(--v-theme-on-surface), 0.66));
  --b-note-inset: rgba(var(--v-theme-on-surface), 0.04);
  --b-note-pad: 22px;
  min-height: 0;
  padding: 0 !important;
  color: rgb(var(--v-theme-on-surface));
  background: rgb(var(--v-theme-surface));
  border: 1px solid var(--b-note-border);
  border-radius: 16px !important;
  box-shadow: 0 18px 48px rgba(var(--v-theme-on-surface), 0.2) !important;
  text-align: start;
  font-size: var(--sd-modern-font-body, 14px);
  line-height: 21px;
  letter-spacing: normal;
  overflow: hidden !important;

  &.b-note-dialog--sheet {
    --b-note-pad: 16px;
    border-radius: 16px 16px 0 0 !important;
  }

  .b-note-dialog__heading {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    gap: 12px;
    padding: 18px var(--b-note-pad);
  }
  .b-note-dialog__identity {
    flex-shrink: 0;
    border-radius: 10px !important;
    background: var(--b-note-inset);
  }
  .b-note-dialog__identity > .v-icon {
    font-size: 21px !important;
    color: var(--b-note-muted);
  }
  .b-note-dialog__heading-copy,
  .b-note-dialog__author-copy {
    flex: 1;
    min-width: 0;
  }
  .b-note-dialog__title {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin: 0;
    font-size: 18px;
    font-weight: 500;
    line-height: 25px;
    letter-spacing: -0.2px;
  }
  .b-note-dialog__count,
  .b-note-dialog__now {
    color: var(--b-note-muted);
    font-size: 13px;
    font-weight: 400;
    line-height: 20px;
    letter-spacing: normal;
  }
  .b-note-dialog__resource {
    margin: 2px 0 0;
    color: var(--b-note-muted);
    font-size: 13px;
    line-height: 20px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .b-note-dialog__content {
    min-height: 0;
    padding: 0 var(--b-note-pad) !important;
    font-size: 14px;
    line-height: 21px;
    letter-spacing: normal;
  }
  .b-note-dialog__preface {
    padding: 14px;
    margin-block-end: 16px;
    border-radius: 10px;
    background: var(--b-note-inset);
    overflow-wrap: anywhere;
  }
  .b-note-dialog__preface :deep(.typo-body) {
    margin: 0 0 9px;
    font-size: 14px;
    line-height: 21px;
  }
  .b-note-dialog__preface :deep(.text-green) {
    color: inherit !important;
    font-size: 13px;
    line-height: 20px;
  }
  .b-note-dialog__preface :deep(b) {
    font-weight: 500;
  }

  // ━━━━ Thread ━━━━
  .b-note-dialog__history {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .b-note-dialog__note {
    display: grid;
    grid-template-columns: 32px minmax(0, 1fr) auto;
    align-items: center;
    gap: 4px 10px;
    padding-block: 14px;
    border-block-start: 1px solid var(--b-note-border);
  }
  .b-note-dialog__avatar {
    flex-shrink: 0;
  }
  .b-note-dialog__author {
    display: block;
    font-size: 14px;
    font-weight: 500;
    line-height: 20px;
    overflow-wrap: anywhere;
  }
  .b-note-dialog__date {
    display: block;
    color: var(--b-note-muted);
    font-size: 13px;
    line-height: 20px;
    overflow-wrap: anywhere;
  }
  // A quiet bubble: the corner nearest the author stays tight.
  .b-note-dialog__body {
    grid-column: 2 / 4;
    margin: 4px 0 0;
    padding: 10px 12px;
    border-radius: 12px;
    border-start-start-radius: 4px;
    background: var(--b-note-inset);
    font-size: 14px;
    line-height: 22px;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .b-note-dialog__note[aria-busy="true"] .b-note-dialog__body {
    opacity: 0.55;
  }

  // ━━━━ Empty state ━━━━
  .b-note-dialog__empty {
    padding-block: 16px 18px;
    border-block-start: 1px solid var(--b-note-border);
  }
  .b-note-dialog__stage {
    padding: 14px 12px;
    border-radius: 14px;
    background: var(--b-note-inset);
  }
  .b-note-dialog__empty-title {
    margin: 16px 0 4px;
    font-size: 16px;
    font-weight: 500;
    line-height: 24px;
  }
  .b-note-dialog__empty-help {
    margin: 0;
    color: var(--b-note-muted);
    font-size: 14px;
    line-height: 22px;
  }

  // ━━━━ Composer ━━━━
  .b-note-dialog__composer {
    flex-shrink: 0;
    padding: 14px var(--b-note-pad) 0;
    border-block-start: 1px solid var(--b-note-border);
  }
  .b-note-dialog__composer-title {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 9px;
    margin: 0 0 8px;
    font-size: 14px;
    font-weight: 500;
    line-height: 21px;
    overflow-wrap: anywhere;
  }
  .b-note-dialog__input :deep(.v-field) {
    border-radius: 9px;
    font-size: 14px;
    line-height: 22px;
  }
  .b-note-dialog__input :deep(.v-field__input) {
    min-height: 88px;
    padding: 10px 12px;
    font-family: inherit;
    font-size: 14px;
    line-height: 22px;
    letter-spacing: normal;
    mask-image: none;
  }
  .b-note-dialog__input :deep(.v-field__input::placeholder) {
    color: var(--b-note-muted);
    opacity: 1;
  }
  .b-note-dialog__input :deep(.v-field__outline) {
    color: var(--b-note-border);
    --v-field-border-opacity: 1;
  }
  .b-note-dialog__input :deep(.v-field--focused .v-field__outline) {
    color: rgb(var(--v-theme-primary));
  }
  .b-note-dialog__input :deep(.v-input__details) {
    min-height: 24px;
    padding: 4px 0 0;
    color: var(--b-note-muted);
    font-size: 13px;
    line-height: 20px;
  }
  .b-note-dialog__input :deep(.v-messages) {
    opacity: 1;
  }
  .b-note-dialog__private {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--b-note-muted);
    font-size: 13px;
    line-height: 20px;
  }
  .b-note-dialog__input :deep(.v-counter) {
    font-size: 13px;
    line-height: 20px;
    opacity: 1;
    direction: ltr;
    unicode-bidi: isolate;
  }

  // ━━━━ Actions ━━━━
  .b-note-dialog__actions {
    flex-shrink: 0;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 9px;
    min-height: 0;
    padding: 14px var(--b-note-pad) 18px;
  }
  .b-note-dialog__button.v-btn {
    min-height: 42px;
    height: auto;
    min-width: 0;
    margin: 0;
    padding: 10px 16px;
    border-radius: 8px;
    font-size: 13px;
    font-weight: 500;
    line-height: 20px;
    text-transform: none;
    letter-spacing: 0 !important;
    text-indent: 0;
  }
  .b-note-dialog__button :deep(.v-btn__content) {
    font-size: inherit;
    font-weight: inherit;
    line-height: inherit;
    letter-spacing: inherit;
  }
  .b-note-dialog__button :deep(.v-icon) {
    font-size: 18px !important;
  }
  .b-note-dialog__button.v-btn--variant-outlined {
    border-color: var(--b-note-border);
  }
  &.b-note-dialog--sheet .b-note-dialog__button.v-btn {
    flex: 1 1 0;
  }
  .b-note-dialog__icon-button.v-btn {
    --sd-modern-icon-button-size: 32px;
    flex: 0 0 32px;
    width: 32px !important;
    min-width: 32px !important;
    height: 32px !important;
    min-height: 32px !important;
    padding: 0;
    border: 1px solid var(--b-note-border);
    border-radius: 8px;
    color: rgb(var(--v-theme-on-surface));
    background: rgb(var(--v-theme-surface));
  }
  .b-note-dialog__close.v-btn {
    --sd-modern-icon-button-size: 34px;
    flex-basis: 34px;
    width: 34px !important;
    min-width: 34px !important;
    height: 34px !important;
    min-height: 34px !important;
  }
  .b-note-dialog__icon-button :deep(.v-icon) {
    font-size: 18px !important;
  }
  .b-note-dialog__delete:not(.v-btn--disabled):hover {
    color: rgb(var(--v-theme-error));
  }
  .b-note-dialog__announcement {
    position: absolute;
    inset-block-start: 0;
    inset-inline-start: 0;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (max-width: 460px), (pointer: coarse) {
    .b-note-dialog__icon-button.v-btn {
      --sd-modern-icon-button-size: 44px;
      flex-basis: 44px;
      width: 44px !important;
      min-width: 44px !important;
      height: 44px !important;
      min-height: 44px !important;
    }
    .b-note-dialog__button.v-btn {
      min-height: 44px;
    }
    .b-note-dialog__input :deep(.v-field__input) {
      font-size: 16px;
    }
  }
  @media (max-width: 460px) {
    .b-note-dialog__heading {
      gap: 10px;
    }
    .b-note-dialog__body {
      grid-column: 1 / 4;
    }
  }
}

// ━━━━ Empty-state story (≤ 4s, once): write → pinned to the item → team sees it, storefront doesn't ━━━━
.b-note-dialog__art {
  display: block;
  width: 100%;
  height: auto;

  * {
    transform-box: fill-box;
  }
  .na-card {
    fill: rgb(var(--v-theme-surface));
    stroke: rgba(var(--v-theme-on-surface), 0.1);
  }
  .na-card--dashed {
    fill: rgba(var(--v-theme-on-surface), 0.03);
    stroke-dasharray: 4 4;
  }
  .na-bar {
    fill: rgba(var(--v-theme-on-surface), 0.13);
  }
  .na-bar--soft {
    fill: rgba(var(--v-theme-on-surface), 0.07);
  }
  .na-accent {
    fill: rgba(var(--sd-modern-illustration-accent-rgb, 147, 66, 193), 0.14);
  }
  .na-symbol,
  .na-check,
  .na-paper-lines,
  .na-action-ink {
    fill: none;
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .na-symbol {
    stroke: rgb(var(--sd-modern-illustration-accent-rgb, 147, 66, 193));
  }
  .na-symbol--muted {
    stroke: rgba(var(--v-theme-on-surface), 0.55);
  }
  // Simulated action: neutral on-surface fill with inverse ink, never the real primary blue.
  .na-action {
    fill: rgb(var(--v-theme-on-surface));
  }
  .na-action-ink {
    stroke: rgb(var(--v-theme-surface));
  }
  .na-action-fill {
    fill: rgb(var(--v-theme-surface));
    opacity: 0.85;
  }
  .na-wire {
    fill: none;
    stroke: rgba(var(--sd-modern-illustration-accent-rgb, 147, 66, 193), 0.55);
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-dasharray: 90;
    stroke-dashoffset: 90;
    animation: b-note-draw 0.7s 0.9s ease-out forwards;
  }
  .na-wire--2 {
    animation-delay: 2.05s;
  }
  .na-paper {
    fill: rgba(var(--sd-modern-illustration-highlight-rgb, 236, 101, 132), 0.12);
    stroke: rgba(var(--sd-modern-illustration-highlight-rgb, 236, 101, 132), 0.6);
    stroke-width: 1.4;
  }
  .na-paper-lines {
    stroke: rgba(var(--sd-modern-illustration-highlight-rgb, 236, 101, 132), 0.75);
  }
  .na-person {
    fill: rgba(var(--sd-modern-illustration-accent-rgb, 147, 66, 193), 0.16);
    stroke: rgb(var(--v-theme-surface));
    stroke-width: 2;
  }
  .na-person--2 {
    fill: rgba(var(--sd-modern-illustration-highlight-rgb, 236, 101, 132), 0.18);
  }
  .na-check {
    stroke: rgb(var(--v-theme-success, 30, 142, 90));
  }

  .na-in {
    animation: b-note-in 0.5s ease-out both;
  }
  .na-press {
    animation: b-note-press 0.5s 0.45s ease-in-out both;
    transform-origin: 50% 50%;
  }
  .na-pin {
    animation: b-note-pin 0.5s 1.55s cubic-bezier(0.2, 0.8, 0.3, 1.2) both;
    transform-origin: 50% 0;
  }
  .na-team {
    animation-delay: 2.75s;
  }
  .na-hidden {
    animation-delay: 3.25s;
  }

  @media (prefers-reduced-motion: reduce) {
    * {
      animation: none !important;
    }
    .na-wire {
      stroke-dashoffset: 0;
    }
  }
}

// The story reads from the composer toward the team, so mirror it in RTL.
.v-locale--is-rtl .b-note-dialog__art {
  transform: scaleX(-1);
}

@keyframes b-note-in {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@keyframes b-note-press {
  0%,
  100% {
    transform: none;
  }
  50% {
    transform: scale(0.94);
  }
}
@keyframes b-note-draw {
  to {
    stroke-dashoffset: 0;
  }
}
@keyframes b-note-pin {
  from {
    opacity: 0;
    transform: translateY(-10px) rotate(-8deg);
  }
  to {
    opacity: 1;
    transform: rotate(-3deg);
  }
}

// Admin does not load Backoffice's modern stylesheet; retain the same tooltip fallback.
.b-note-dialog__tooltip :deep(.v-overlay__content) {
  box-sizing: border-box;
  width: max-content !important;
  min-width: 0 !important;
  max-width: var(
    --sd-modern-tooltip-max-width,
    min(320px, calc(100vw - 32px))
  ) !important;
  padding: 14px 16px;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.12);
  border-radius: 12px;
  color: rgb(var(--v-theme-on-surface));
  background: rgb(var(--v-theme-surface));
  box-shadow: 0 6px 24px rgba(var(--v-theme-on-surface), 0.12);
  font-size: 13px;
  line-height: 1.7;
  white-space: normal !important;
  overflow-wrap: anywhere;
  text-align: start;
}
</style>
