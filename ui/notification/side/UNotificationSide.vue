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

<template>
  <div>
    <section
      v-show="toastCount > 0"
      ref="toastDock"
      class="sd-toast"
      :class="{ 'sd-toast--dark': dark }"
      :aria-label="$t('global.notification.title')"
      @focusin="rememberToastFocus"
    >
      <div v-if="toastCount > 1" class="sd-toast__heading">
        <div class="sd-toast__heading-title">
          <strong>{{ $t("global.notification.title") }}</strong>
          <span class="sd-toast__count">{{ $n(toastCount) }}</span>
        </div>
        <button type="button" class="sd-toast__dismiss" @click="dismissAllToasts">
          {{ $t("global.notification.dismiss_all") }}
        </button>
      </div>

      <notifications
        :group="toastGroup"
        position="bottom right"
        width="100%"
        pause-on-hover
        class="sd-toast__list"
        @start="toastCount++"
        @destroy="onToastDestroyed"
      >
        <template #body="{ item, close }">
          <div class="sd-toast__item" :data-kind="item.type">
            <v-img
              v-if="item.data?.img"
              :src="item.data.img"
              class="sd-toast__image"
              height="30"
              width="30"
            />
            <span v-else class="sd-toast__mark" aria-hidden="true">
              <v-icon :icon="item.data?.icon || toastIcons[item.type || ''] || 'info_outline'" size="17" />
            </span>

            <div class="sd-toast__message" :role="item.type === 'error' ? 'alert' : 'status'">
              <div v-if="item.title" class="sd-toast__title" v-html="messageHtml(item.title)"></div>
              <div v-if="item.text" class="sd-toast__text" v-html="messageHtml(item.text)"></div>
            </div>

            <v-tooltip
              location="top"
              :text="$t('global.actions.close')"
              :z-index="10000000"
              open-on-focus
            >
              <template #activator="{ props }">
                <button
                  v-bind="props"
                  type="button"
                  class="sd-toast__close"
                  :aria-label="$t('global.actions.close')"
                  @click.stop="close"
                >
                  <v-icon icon="close" size="16" aria-hidden="true" />
                </button>
              </template>
            </v-tooltip>

            <!-- The native toast creates a timer only for time-limited items. -->
            <span
              v-if="'timer' in item && item.length > 0"
              class="sd-toast__progress"
              :style="{ '--toast-duration': `${item.length}ms` }"
              aria-hidden="true"
            />
          </div>
        </template>
      </notifications>
    </section>

    <v-dialog
      v-model="alert_dialog"
      :max-width="
        alert_dialog_alternative ? 620 : Math.max(
          480,
          (alert_dialog_accept_button + alert_dialog_reject_button).length * 11,
        )
      "
      content-class="no-shadow-dialog"
      scrollable
    >
      <v-card :min-height="240" class="text-start rounded-28px" color="#e5e5e5">
        <template v-slot:title>
          <div class="text-wrap d-flex align-start">
            <div class="pe-2 flex-grow-1" v-html="alert_dialog_title"></div>
            <v-icon color="#bbb">error_outline</v-icon>
          </div>
        </template>

        <v-card-text class="typo-body">
          <div v-html="alert_dialog_message"></div>
        </v-card-text>

        <v-card-actions>
          <div class="widget-buttons" :class="{ 'd-flex flex-wrap ga-2': alert_dialog_alternative }">
            <v-btn
              color="#333"
              :size="alert_dialog_alternative ? 'large' : 'x-large'"
              variant="text"
              @click="alert_dialog = false"
            >
              <v-icon start>close</v-icon>
              {{ alert_dialog_reject_button }}
            </v-btn>

            <v-btn
              v-if="alert_dialog_alternative"
              color="#333"
              size="large"
              variant="outlined"
              @click="onAlternative"
            >
              {{ alert_dialog_alternative.label }}
            </v-btn>

            <v-btn
              :color="color"
              :size="alert_dialog_alternative ? 'large' : 'x-large'"
              variant="flat"
              @click="onAccept"
            >
              <v-icon class="me-1">check</v-icon>
              {{ alert_dialog_accept_button }}
            </v-btn>
          </div>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script lang="ts">
import { Notifications, notify, type NotificationItem } from "@kyvg/vue3-notification";
import {EventBus} from "@selldone/components-vue/utils/events/EventBus.ts";
import { toRaw } from "vue";

const toastGroup = "regular-notifications";
const toastIcons: Record<string, string> = {
  error: "highlight_off",
  warn: "warning_amber",
  warning: "warning_amber",
  award: "card_giftcard",
  success: "check_circle_outline",
  message: "chat_bubble_outline",
};
const messageTags = new Set([
  "p", "div", "span", "br", "hr", "b", "strong", "i", "em", "u",
  "small", "code", "pre", "ol", "ul", "li", "a",
]);
const blockedMessageTags = new Set([
  "script", "style", "iframe", "object", "embed", "template", "base", "meta", "link",
]);

export default {
  name: "UNotificationSide",
  components: { Notifications },
  props: { dark: Boolean },
  data: () => ({
    toastGroup,
    toastIcons,
    toastCount: 0,
    destroyedToasts: new WeakSet<NotificationItem>(),
    focusBeforeToast: null as HTMLElement | null,
    alert_dialog: false,
    alert_dialog_title: "",
    alert_dialog_message: "",
    alert_dialog_accept_button: "",
    alert_dialog_reject_button: "",
    alert_dialog_callback: null,
    alert_dialog_alternative: null as { label: string; callback: () => void } | null,
    color: "red",
  }),

  created() {
    //█████████████████████████████████████████████████████████████
    //――――――――――――――――――――――――― Event Bus ―――――――――――――――――――――――――
    //█████████████████████████████████████████████████████████████
    EventBus.$on(
      "alert-dialog",
      ({ title, message, accept, reject, callback, alternative, color }) => {
        this.alert_dialog_title = title;
        this.alert_dialog_message = message;
        this.alert_dialog_accept_button = accept;
        this.alert_dialog_reject_button = reject;
        this.alert_dialog_callback = callback;
        this.alert_dialog_alternative = alternative ?? null;
        this.alert_dialog = true;
        this.color = color;
      },
    );
  },

  beforeUnmount() {
    EventBus.$off("alert-dialog");
  },
  methods: {
    rememberToastFocus(event: FocusEvent) {
      const dock = this.$refs.toastDock as HTMLElement;
      if (event.relatedTarget instanceof HTMLElement && !dock.contains(event.relatedTarget)) {
        this.focusBeforeToast = event.relatedTarget;
      }
    },
    onToastDestroyed(item: NotificationItem & { timer?: unknown }) {
      const record = toRaw(item);
      if (this.destroyedToasts.has(record)) return;
      this.destroyedToasts.add(record);
      // The library has stopped this timer. A leaving wrapper can still receive mouseleave.
      delete item.timer;
      this.toastCount--;
      const active = document.activeElement;
      const wrapper = active?.closest(".vue-notification-wrapper");
      if (
        wrapper?.getAttribute("data-id") === String(item.id) ||
        (this.toastCount < 2 && active?.classList.contains("sd-toast__dismiss"))
      ) {
        this.$nextTick(() => this.restoreToastFocus(active));
      }
    },
    dismissAllToasts() {
      const active = document.activeElement;
      notify({ group: toastGroup, clear: true });
      this.$nextTick(() => this.restoreToastFocus(active));
    },
    restoreToastFocus(previous: Element | null) {
      if (document.activeElement !== previous && document.activeElement !== document.body) return;
      const dock = this.$refs.toastDock as HTMLElement | undefined;
      const next = dock?.querySelector<HTMLElement>(
        ".vue-notification-wrapper:not(.vn-fade-leave-active) .sd-toast__close",
      );
      if (this.toastCount > 0 && next) next.focus();
      else if (this.focusBeforeToast?.isConnected) this.focusBeforeToast.focus();
    },
    messageHtml(value: unknown) {
      if (typeof value !== "string") return "";
      // Parse in an inert template and retain only message formatting and safe links.
      const template = document.createElement("template");
      template.innerHTML = value;
      for (const element of template.content.querySelectorAll("*")) {
        const tag = element.localName;
        if (element.namespaceURI !== "http://www.w3.org/1999/xhtml" || blockedMessageTags.has(tag)) {
          element.remove();
          continue;
        }
        if (!messageTags.has(tag)) {
          element.replaceWith(...element.childNodes);
          continue;
        }
        const href = tag === "a" ? element.getAttribute("href") : null;
        const dir = element.getAttribute("dir");
        for (const attribute of Array.from(element.attributes)) element.removeAttribute(attribute.name);
        if (dir && ["ltr", "rtl", "auto"].includes(dir)) element.setAttribute("dir", dir);
        if (!href || /[\u0000-\u001f\u007f]/.test(href)) continue;
        try {
          const url = new URL(href, document.baseURI);
          if (!["http:", "https:", "mailto:"].includes(url.protocol) || url.username || url.password) continue;
          element.setAttribute("href", href);
          if (url.protocol !== "mailto:" && url.origin !== window.location.origin) {
            element.setAttribute("target", "_blank");
            element.setAttribute("rel", "noopener noreferrer");
          }
        } catch {
          // Invalid links retain their readable text.
        }
      }
      return template.innerHTML;
    },
    onAlternative() {
      this.alert_dialog = false;
      this.alert_dialog_alternative?.callback();
    },
    onAccept() {
      if (
        this.alert_dialog_callback &&
        typeof this.alert_dialog_callback === "function"
      ) {
        this.alert_dialog_callback();
      }
      this.alert_dialog = false;
    },
  },
};
</script>

<style lang="scss" scoped>
.sd-toast {
  --toast-surface: light-dark(#fff, #282330);
  --toast-inset: light-dark(#f4f4f7, #342f3d);
  --toast-ink: light-dark(#1d2027, #f8f6fa);
  --toast-muted: light-dark(#565a65, #c0bac7);
  --toast-line: light-dark(#e1e2e8, #443d4a);
  --toast-focus: light-dark(#1b65cc, #8cbcff);
  --toast-side: max(14px, env(safe-area-inset-left), env(safe-area-inset-right));
  --toast-bottom: max(12px, env(safe-area-inset-bottom));
  --toast-close-size: 32px;
  position: fixed;
  z-index: 9999999;
  inset-inline-end: var(--toast-side);
  inset-block-end: var(--toast-bottom);
  inline-size: min(300px, calc(100% - 2 * var(--toast-side)));
  max-block-size: calc(100dvh - var(--toast-bottom) - max(12px, env(safe-area-inset-top)));
  display: flex;
  flex-direction: column;
  background: var(--toast-surface);
  color: var(--toast-ink);
  border: 1px solid var(--toast-line);
  border-radius: 8px;
  box-shadow: 0 6px 26px light-dark(#21172524, #00000066), 0 1px 3px light-dark(#2117250e, #00000038);
  font: inherit;
  font-size: 13px;
  line-height: 18px;
  text-align: start;

  &--dark { color-scheme: dark; }

  &__heading {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    flex: none;
    gap: 0 6px;
    min-block-size: 43px;
    padding-inline: 13px 8px;
    border-block-end: 1px solid var(--toast-line);
  }

  &__heading-title { display: flex; align-items: center; gap: 7px; }

  &__count {
    min-inline-size: 19px;
    padding: 1px 4px;
    border-radius: 4px;
    background: var(--toast-inset);
    color: var(--toast-muted);
    font-size: 11px;
    font-weight: 650;
    text-align: center;
  }

  &__list.vue-notification-group {
    position: relative;
    min-block-size: 0;
    overflow: auto;
    overscroll-behavior: contain;
    border-radius: inherit;
  }

  &__item {
    position: relative;
    display: grid;
    grid-template-columns: 30px minmax(0, 1fr) var(--toast-close-size);
    align-items: start;
    gap: 9px;
    padding-block: 11px;
    padding-inline: 0 6px;
    margin-inline: 13px 4px;
    min-block-size: 63px;
  }

  :deep(.vue-notification-wrapper + .vue-notification-wrapper) &__item { border-block-start: 1px solid var(--toast-line); }

  &__progress {
    position: absolute;
    inset-inline: 0 9px;
    inset-block-end: 3px;
    block-size: 2px;
    overflow: hidden;
    border-radius: 2px;
    background: var(--toast-line);
    pointer-events: none;

    &::before {
      content: "";
      display: block;
      block-size: 100%;
      border-radius: inherit;
      background: var(--toast-mark, light-dark(#205fbb, #3174cd));
      transform-origin: left center;
      animation: sd-toast-countdown var(--toast-duration) linear both;
    }

    &:dir(rtl)::before { transform-origin: right center; }
  }

  :deep(.vue-notification-wrapper:hover) &__progress::before { animation-play-state: paused; }

  &__mark, &__image { border-radius: 6px; margin-block-start: 1px; }

  &__mark {
    display: grid;
    place-items: center;
    inline-size: 30px;
    block-size: 30px;
    color: #fff;
    background: var(--toast-mark, light-dark(#205fbb, #3174cd));
  }

  &__item[data-kind="success"] { --toast-mark: light-dark(#167047, #198053); }
  &__item[data-kind="error"] { --toast-mark: light-dark(#b92946, #ce405a); }
  &__item:is([data-kind="warn"], [data-kind="warning"]) { --toast-mark: light-dark(#905914, #a2660f); }
  &__item[data-kind="award"] { --toast-mark: light-dark(#6443a7, #7753b3); }
  &__item[data-kind="message"] { --toast-mark: light-dark(#496371, #577682); }

  &__message { min-inline-size: 0; overflow-wrap: anywhere; }
  &__title { font-weight: 680; }
  &__text { color: var(--toast-muted); }
  &__title + &__text { margin-block-start: 2px; }

  &__message :deep(p + p) { margin-block-start: 6px; }
  &__message :deep(:is(ul, ol)) { margin-block: 4px; padding-inline-start: 18px; }
  &__message :deep(pre) { white-space: pre-wrap; }
  &__message :deep(hr) { border: 0; border-block-start: 1px solid var(--toast-line); margin-block: 6px; }
  &__message :deep(a) { color: var(--toast-focus); text-decoration: underline; }

  &__close, &__dismiss {
    min-block-size: var(--toast-close-size);
    appearance: none;
    background: transparent;
    border: 0;
    padding: 0;
    color: var(--toast-muted);
    border-radius: 6px;
    font: inherit;
    cursor: pointer;

    &:hover { background: var(--toast-inset); }
    &:focus-visible { outline: 2px solid var(--toast-focus); outline-offset: -2px; }
  }

  &__close { display: grid; place-items: center; inline-size: var(--toast-close-size); margin-block-start: -1px; }
  &__dismiss { padding-inline: 6px; font-size: 12px; font-weight: 620; }

  @media (max-width: 600px), (pointer: coarse) {
    --toast-side: max(10px, env(safe-area-inset-left), env(safe-area-inset-right));
    --toast-close-size: 44px;

    &__item { padding-block: 8px; padding-inline-end: 0; gap: 7px; }
    &__close { margin-block-start: 0; }
  }

  @media (prefers-reduced-motion: reduce) {
    :deep(.vue-notification-wrapper) { transition: none !important; }
    &__progress { display: none; }
  }
}

@keyframes sd-toast-countdown {
  from { transform: scaleX(1); }
  to { transform: scaleX(0); }
}
</style>
