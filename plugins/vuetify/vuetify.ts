/*
 * Copyright (c) 2023. Selldone® Business OS™
 *
 * Author: M.Pajuhaan
 * Web: https://selldone.com
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 *
 * All rights reserved. In the weave of time, where traditions and innovations intermingle, this content was crafted.
 * From the essence of thought, through the corridors of creativity, each word, and sentiment has been molded.
 * Not just to exist, but to inspire. Like an artist's stroke or a sculptor's chisel, every nuance is deliberate.
 * Our journey is not just about reaching a destination, but about creating a masterpiece.
 * Tread carefully, for you're treading on dreams.
 */
import "./array-copy-polyfill";
import "./vuetify-override.scss";

import { createVuetify, VuetifyOptions } from "vuetify";
import * as components from "vuetify/components";
import * as directives from "vuetify/directives";

import { SetupService } from "@selldone/core-js/server/SetupService";
import { aliases, md } from "vuetify/iconsets/md";
import { shopQuotaIcons } from "./shop-quota-icons";
import { scopeIcons } from "./scope-icons";
import { checkboxIcons } from "./checkbox-icons";

//import "@fortawesome/fontawesome-free/css/all.css"; // Ensure your project is capable of handling css files
import { fa } from "vuetify/iconsets/fa";
import { createVueI18nAdapter } from "vuetify/locale/adapters/vue-i18n";
import { I18n, useI18n } from "vue-i18n";
//import { VTreeview } from "vuetify/labs/VTreeview";
// Define the Vuetify options.
const vuetifyOptions: VuetifyOptions = {
  components: {
    ...components,
   // VTreeview,
  },
  directives,
  // Also colors v-checkbox and the checkboxes inside selects and tables; a `color` prop still wins.
  defaults: { VCheckboxBtn: { color: "primary" } },
  display: {
    thresholds: { md: 960, lg: 1280, xl: 1920, xxl: 2560 },
  },

  theme: {
    defaultTheme: "light", // Set the default theme
    themes: {
      light: {
        dark: false,
        variables: { "elevation-overlay-color": "transparent" },
        colors: {
          //   'on-background': '#000',
          //   'on-surface': '#000',

          // Define primary, secondary, accent, error, info, success, and warning colors.
          primary: SetupService.ColorThemeLight(),
          secondary: SetupService.ColorThemeDark(),
          accent: "#FFA000",
          error: "#FF5252",
          info: "#9964e3",
          success: "#4CAF50",
          warning: "#FFC107",
        },
      },
      dark: {
        dark: true,
        variables: { "elevation-overlay-color": "transparent" },
        colors: {
          // Define primary, secondary, accent, error, info, success, and warning colors.
          primary: SetupService.ColorThemeLight(),
          secondary: SetupService.ColorThemeDark(),
          accent: "#FFA000",
          error: "#FF5252",
          info: "#9964e3",
          success: "#4CAF50",
          warning: "#FFC107",
        },
      },
    },
  },
  icons: {
    defaultSet: "md",
    aliases: { ...aliases, ...checkboxIcons },
    sets: {
      md,
      fa,
      quota: shopQuotaIcons,
      scope: scopeIcons,
    },
  },
};

// Create and export a Vuetify instance with the defined options.

export function VuetifyInstance(i18n: I18n<any>) {
  vuetifyOptions.locale = {
    adapter: createVueI18nAdapter({ i18n, useI18n }),
  };
  return createVuetify(vuetifyOptions);
}
