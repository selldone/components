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
  <div v-if="languages?.length" class="sd-modern-input-action-host">
    <v-btn
      :aria-label="`${buttonText || $t('translation_button.header')} | ${label || getName(translationKey)}`"
      class="position-relative"
      :class="buttonText ? 'sd-modern-button sd-modern-button--inline' : 'sd-modern-input-action'"
      :icon="!buttonText"
      :size="buttonText ? undefined : 'var(--append-inner-button-size)'"
      :prepend-icon="buttonText ? 'translate' : undefined"
      variant="text"
      type="button"
      @click="showTranslations()"
    >
      <template v-if="buttonText">{{ buttonText }}</template>
      <v-icon v-else>translate</v-icon>
      <v-tooltip activator="parent" content-class="sd-modern-tooltip text-start" location="top">
        {{ $t('translation_button.header') }} | {{ label || getName(translationKey) }}
      </v-tooltip>
      <div
        v-if="number_translated > 0"
        :style="{
          '--percent':
            Math.round((number_translated * 100) / languages.length) + '%',
          '--color':
            number_translated >= languages.length ? '#4CAF50' : '#0b6aaa',
        }"
        class="s-lang-completed"
      ></div>
    </v-btn>
    <v-bottom-sheet
      v-model="dialog"
      content-class="no-shadow-dialog"
      max-width="720"
      :persistent="busy_auto_translate || translating_all"
      scrollable
      width="90%"
    >
      <v-card class="b-translation-dialog rounded-t-xl rounded-b-0 text-start">
        <header class="b-translation-dialog__header">
          <span class="b-translation-dialog__icon"><v-icon size="20" aria-hidden="true">translate</v-icon></span>
          <div class="b-translation-dialog__heading">
            <h2>{{ label || getName(translationKey) }}</h2>
            <p>
              {{ $t("translation_button.header") }} ·
              {{ $t("translation_button.progress", { count: filled_languages.length, total: languages.length }) }}
            </p>
          </div>
        </header>

        <v-card-text class="b-translation-dialog__body">
          <!-- The default-language text every translation starts from. -->
          <div v-if="defaultValue" class="b-translation-dialog__source">
            <span class="b-translation-dialog__caption">
              {{ $t("translation_button.source", { language: getLanguageName(shop_default_language) }) }}
            </span>
            <p>{{ defaultValue }}</p>
          </div>

          <!-- Translate all: one request fills every empty language; written text is never replaced. -->
          <div v-if="isStringMode && canAutoTranslate && defaultValue" class="b-translation-dialog__auto">
            <div class="b-translation-dialog__auto-text">
              <strong>{{ $t("translation_button.auto_action") }}</strong>
              <p>
                {{ untranslated_languages.length ? $t("translation_button.auto_all_hint") : $t("translation_button.all_filled") }}
                {{ $t("translation_button.auto_credit_hint") }}
              </p>
            </div>
            <v-btn
              :loading="translating_all"
              :disabled="!untranslated_languages.length || busy || busy_auto_translate"
              class="b-translation-dialog__auto-action"
              color="primary"
              prepend-icon="g_translate"
              variant="flat"
              @click="autoTranslateAll()"
            >
              {{ $t("translation_button.auto_all_action") }}
            </v-btn>
          </div>

          <div v-if="isStringMode" class="b-translation-dialog__languages">
            <v-text-field
              v-for="language in languages"
              :key="language"
              v-model="pack[language]"
              :label="getLanguageName(language)"
              :readonly="translating.includes(language)"
              class="sd-modern-underlined-field"
              hide-details
              persistent-placeholder
              variant="underlined"
            >
              <template v-slot:append-inner>
                <v-progress-circular
                  v-if="translating.includes(language)"
                  color="primary"
                  indeterminate
                  size="18"
                  width="2"
                  :aria-label="$t('translation_button.translate_one', { language: getLanguageName(language) })"
                />
                <v-icon
                  v-else-if="pack[language]"
                  class="b-translation-dialog__done"
                  color="success"
                  size="18"
                  role="img"
                  :aria-label="$t('translation_button.translated')"
                >
                  check_circle
                </v-icon>
                <!-- Translate only this language; the button lives inside its empty field. -->
                <v-btn
                  v-else-if="canAutoTranslate && defaultValue"
                  :aria-label="$t('translation_button.translate_one', { language: getLanguageName(language) })"
                  :disabled="busy || busy_auto_translate || translating_all"
                  class="sd-modern-input-action"
                  icon
                  type="button"
                  variant="text"
                  @click="autoTranslate(language)"
                >
                  <v-icon>g_translate</v-icon>
                  <v-tooltip activator="parent" content-class="sd-modern-tooltip text-start" location="top">
                    {{ $t("translation_button.translate_one", { language: getLanguageName(language) }) }}
                  </v-tooltip>
                </v-btn>
              </template>
            </v-text-field>
          </div>
        </v-card-text>

        <v-card-actions class="b-translation-dialog__actions">
          <v-btn
            :disabled="busy_auto_translate || translating_all"
            class="b-translation-dialog__button"
            prepend-icon="close"
            variant="text"
            @click="dialog = false"
          >
            {{ $t("global.actions.close") }}
          </v-btn>
          <v-btn
            :loading="busy"
            :disabled="busy_auto_translate || translating_all"
            class="b-translation-dialog__button b-translation-dialog__save"
            color="primary"
            prepend-icon="save"
            variant="flat"
            @click="save()"
          >
            {{ $t("global.actions.save") }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-bottom-sheet>
  </div>
</template>

<script lang="ts">
import { ShopOptionsHelper } from "@selldone/core-js/helper/shop/ShopOptionsHelper";

import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

export default {
  name: "BTranslationButton",
  components: {},
  emits: ["update:translations"],
  props: {
    shop: { required: true, type: Object },
    buttonText: String,
    label: {},
    defaultValue: {},
    translations: {
      type: Object,
      /**
       * structure: {  en:{title:'',title_en:'',...}  , dk:{title:'',title_en:'',...}  }
       */
    },
    translationKey: {
      required: true,
      type: String,
    },
    url: {
      required: true,
      type: String,
    },
    isStringMode: {
      default: false,
      type: Boolean,
    },
    isProductSpecMode: {
      default: false,
      type: Boolean,
    },
  },
  data: () => ({
    dialog: false,
    busy: false,

    pack: {},

    busy_auto_translate: false,
    translating: [] as string[], // Languages of the pending auto-translation request.
    translating_all: false,
  }),

  computed: {
    IS_VENDOR_PANEL() {
      /*🟢 Vendor Panel 🟢*/
      return (
        this.$route.params.vendor_id &&
        this.$route.matched.some((record) => record.meta.vendor)
      );
    },

    canAutoTranslate() {
      return !this.IS_VENDOR_PANEL || this.shop?.vendor_ai_enabled === true;
    },

    languages() {
      return ShopOptionsHelper.GetLanguages(this.shop).filter(
        (l) => l !== this.shop_default_language,
      );
    },
    shop_default_language() {
      return this.shop.language;
    },
    translated_languages() {
      let out = [];

      this.languages.forEach((lang) => {
        if (this.translations?.hasOwnProperty(lang)) {
          const _translation = this.translations[lang];
          if (
            _translation[this.translationKey] &&
            _translation[this.translationKey].trim() !== ""
          ) {
            out.push(lang);
          }
        }
      });

      return out;
    },

    number_translated() {
      return this.translated_languages.length;
    },

    untranslated_languages() {
      return this.languages.filter((language) => !this.pack[language]);
    },
    filled_languages() {
      return this.languages.filter((language) => this.pack[language]);
    },
  },

  methods: {
    showTranslations() {
      this.pack = {};

      // Initialize:
      this.languages.forEach((_lang) => {
        this.pack[_lang] = null;
      });

      // Set value from existing translations:
      if (this.translations && !Array.isArray(this.translations)) {
        Object.keys(this.translations).forEach((_lang) => {
          const _value = this.translations[_lang];
          this.pack[_lang] = _value ? _value[this.translationKey] : null;
        });
      }

      this.dialog = true;
    },
    save() {
      this.busy = true;
      axios
        .put(this.url, {
          pack: this.pack,
        })
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
          } else {
            this.$emit("update:translations", data.translations);
            NotificationService.showSuccessAlert(null, "Translation successfully saved!");
            this.dialog = false;
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy = false;
        });
    },

    autoTranslate(language: string) {
      return this.translateLanguages([language]);
    },
    // One request for every empty language; AI credits pay per target language.
    async autoTranslateAll() {
      if (!this.canAutoTranslate || this.busy_auto_translate || this.translating_all) return;
      this.translating_all = true;
      try {
        await this.translateLanguages(this.untranslated_languages);
      } finally {
        this.translating_all = false;
      }
    },

    // Resolves true when translated, false when refused; text already in a field is never replaced.
    translateLanguages(languages: string[]) {
      languages = languages.filter((language) => this.untranslated_languages.includes(language));
      if (!this.canAutoTranslate || this.busy_auto_translate || !languages.length) return;

      this.busy_auto_translate = true;
      this.translating = languages;
      return axios
        .post(
          this.IS_VENDOR_PANEL
            ? window.VAPI.POS_MY_VENDOR_TRANSLATE(this.$route.params.vendor_id)
            : window.API.POS_SHOP_TRANSLATE(this.shop.id),
          {
            text: this.defaultValue,
            from_language: this.shop_default_language,
            to_languages: languages,
          },
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
            return false;
          }
          languages.forEach((language) => {
            if (!this.pack[language] && data.translates?.[language]) this.pack[language] = data.translates[language];
          });
          return true;
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
          return false;
        })
        .finally(() => {
          this.busy_auto_translate = false;
          this.translating = [];
        });
    },
  },
};
</script>

<style lang="scss" scoped>
.s-lang-completed {
  position: absolute;
  right: -2px;
  top: 2%;
  bottom: 2%;
  background-color: #eee;
  border-radius: 2px;
  width: 3px;
  height: 96%;
  overflow: hidden;

  &:after {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    content: "";
    background-color: var(--color);
    height: var(--percent);
  }
}

.sd-modern-underlined-field .sd-modern-input-action-host .s-lang-completed {
  inset: 4px auto;
  inset-inline-end: 3px;
  height: auto;
}

// The sheet is teleported outside the page canvas, so it carries the modern tokens itself.
.b-translation-dialog {
  --sd-modern-border: rgba(var(--v-theme-on-surface), 0.09);
  --sd-modern-muted: rgba(var(--v-theme-on-surface), 0.66);
  --sd-modern-inset: rgba(var(--v-theme-on-surface), 0.035);
  font-family: inherit;
  font-size: 14px;
  line-height: 1.5;

  &__header {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 22px 24px 4px;
  }

  &__icon {
    display: grid;
    place-items: center;
    flex: 0 0 40px;
    height: 40px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 12px;
  }

  &__heading {
    min-width: 0;

    h2 {
      margin: 0;
      font-family: inherit;
      font-size: 17px;
      font-weight: 600;
      line-height: 24px;
      letter-spacing: -0.2px;
      overflow-wrap: anywhere;
    }

    p {
      margin: 2px 0 0;
      color: var(--sd-modern-muted);
      font-size: 13px;
      line-height: 19px;
    }
  }

  &__source {
    padding: 12px 14px;
    background: var(--sd-modern-inset);
    border-radius: 12px;

    p {
      margin: 2px 0 0;
      white-space: pre-line;
      overflow-wrap: anywhere;
    }
  }

  &__caption {
    color: var(--sd-modern-muted);
    font-size: 11px;
    font-weight: 500;
    line-height: 16px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  &__auto {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px 20px;
    margin-block-start: 16px;
    padding-block: 14px;
    border-block: 1px solid var(--sd-modern-border);
  }

  &__auto-text {
    flex: 1 1 260px;
    min-width: 0;

    strong {
      font-weight: 600;
    }

    p {
      margin: 2px 0 0;
      color: var(--sd-modern-muted);
      font-size: 13px;
      line-height: 19px;
    }
  }

  &__auto-action,
  &__button {
    min-height: 40px;
    padding-inline: 16px;
    border-radius: 10px;
    font-size: 14px;
    font-weight: 500;
    letter-spacing: 0;
    text-transform: none;
  }

  &__languages {
    display: grid;
    gap: 14px;
    margin-block-start: 14px;
  }

  // Same footprint as the 32px field action it replaces once a language has text.
  &__done {
    margin-inline: 7px;
  }

  &__actions {
    justify-content: flex-end;
    gap: 8px;
    padding: 12px 24px 20px;
    border-block-start: 1px solid var(--sd-modern-border);
  }

  @media (max-width: 600px) {
    &__header {
      padding: 18px 18px 4px;
    }

    &__auto-action {
      flex: 1 1 100%;
    }

    &__actions {
      padding: 12px 18px 18px;
    }

    &__save {
      flex: 1 1 auto;
    }
  }

  @media (max-width: 600px), (pointer: coarse) {
    &__auto-action,
    &__button {
      min-height: 44px;
    }
  }
}
</style>
