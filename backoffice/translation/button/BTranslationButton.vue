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
      :aria-label="`${$t('translation_button.header')} | ${label || getName(translationKey)}`"
      class="position-relative sd-modern-input-action"
      icon
      size="var(--append-inner-button-size)"
      variant="text"
      type="button"
      @click="showTranslations()"
    >
      <v-icon>translate</v-icon>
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
      max-width="860"
      :persistent="busy_auto_translate"
      scrollable
      width="90%"
    >
      <v-card class="rounded-t-xl rounded-b-0 text-start">
        <v-card-title class="d-flex align-center">
          <v-icon class="me-1" color="#333">translate</v-icon>
          {{ $t("translation_button.header") }} | {{ label }}
        </v-card-title>
        <v-card-text class="text-start">
          <p v-if="defaultValue" class="mb-3">
            <b>{{ $t("global.commons.default") }} :</b>
            {{ defaultValue }}
          </p>
          <div class="max-widget-width mx-auto">
            <div v-if="canAutoTranslate && defaultValue && untranslated_languages.length" class="mb-5">
              <div class="d-flex flex-wrap align-center ga-2">
                <v-select
                  v-model="target_language"
                  :items="target_languages"
                  :label="$t('translation_button.target_language')"
                  :disabled="busy_auto_translate || busy"
                  class="flex-grow-1"
                  hide-details
                  variant="outlined"
                />
                <v-btn
                  :loading="busy_auto_translate"
                  :disabled="!untranslated_languages.includes(target_language) || busy"
                  color="primary"
                  prepend-icon="g_translate"
                  size="large"
                  @click="autoTranslate(target_language)"
                >
                  {{ $t('translation_button.auto_action') }}
                </v-btn>
              </div>
              <p class="mt-2">{{ $t('translation_button.auto_credit_hint') }}</p>
            </div>
            <div v-for="language in languages" :key="language" class="py-2">
              <v-text-field
                v-if="isStringMode"
                v-model="pack[language]"
                :label="getLanguageName(language)"
                :readonly="busy_auto_translate && target_language === language"
                hide-details
                variant="outlined"
              >
                <template v-slot:append-inner>
                  <v-scale-transition>
                    <v-icon v-if="pack[language]" color="green"
                      >check_circle
                    </v-icon>
                  </v-scale-transition>
                </template>
              </v-text-field>
            </div>
          </div>
        </v-card-text>

        <v-card-actions>
          <div class="widget-buttons">
            <v-btn :disabled="busy_auto_translate" size="x-large" variant="text" @click="dialog = false">
              <v-icon start>close</v-icon>
              {{ $t("global.actions.close") }}
            </v-btn>

            <v-btn
              :loading="busy"
              :disabled="busy_auto_translate"
              color="primary"
              size="x-large"
              variant="elevated"
              @click="save()"
            >
              <v-icon start>save</v-icon>
              {{ $t("global.actions.save") }}
            </v-btn>
          </div>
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
    target_language: null as string | null,

    busy_auto_translate: false,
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
    target_languages() {
      return this.untranslated_languages.map((language) => ({
        title: this.getLanguageName(language),
        value: language,
      }));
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

      this.target_language = this.untranslated_languages.length === 1
        ? this.untranslated_languages[0]
        : null;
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
      if (!this.canAutoTranslate || this.busy_auto_translate || !this.untranslated_languages.includes(language)) return;

      this.busy_auto_translate = true;
      return axios
        .post(
          this.IS_VENDOR_PANEL
            ? window.VAPI.POS_MY_VENDOR_TRANSLATE(this.$route.params.vendor_id)
            : window.API.POS_SHOP_TRANSLATE(this.shop.id),
          {
            text: this.defaultValue,
            from_language: this.shop_default_language,
            to_languages: [language],
          },
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
          } else {
            this.pack[language] = data.translates[language];
            this.target_language = null;
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_auto_translate = false;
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
</style>
