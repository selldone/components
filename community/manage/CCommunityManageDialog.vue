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

<template>
  <v-dialog
    :fullscreen="$vuetify.display.smAndDown"
    :model-value="modelValue"
    content-class="c-manage-dialog"
    max-width="1180"
    scrollable
    transition="dialog-bottom-transition"
    width="100%"
    @update:model-value="(val) => $emit('update:modelValue', val)"
  >
    <div
      :aria-label="$t('community.page.manage')"
      class="c-modern c-manage"
      role="document"
    >
      <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Header ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
      <header class="c-manage__bar">
        <span class="c-manage__avatar">
          <img
            v-if="community.image"
            :src="getShopImagePath(community.image)"
            alt=""
          />
          <i v-else aria-hidden="true" class="c-ms">forum</i>
        </span>
        <div class="c-manage__identity">
          <p>{{ $t("community.page.manage") }}</p>
          <h2 dir="auto">{{ community.title }}</h2>
        </div>
        <button
          :aria-label="$t('global.actions.close')"
          class="c-manage__close"
          type="button"
          @click="$emit('update:modelValue', false)"
        >
          <i aria-hidden="true" class="c-ms">close</i>
        </button>
      </header>

      <div class="c-manage__body">
        <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Sections ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
        <nav
          :aria-label="$t('community.community.modern.sections_label')"
          class="c-manage__rail"
        >
          <div
            v-for="group in groups"
            :key="group.title"
            :aria-label="group.title"
            class="c-manage__group"
            role="group"
          >
            <p aria-hidden="true" class="c-manage__caption">
              {{ group.title }}
            </p>
            <button
              v-for="item in group.items"
              :key="item.value"
              :aria-current="item.value === active.value ? 'page' : undefined"
              class="c-manage__item"
              type="button"
              @click="select(item.value)"
            >
              <i aria-hidden="true" class="c-ms -s18">{{ item.icon }}</i>
              <span>{{ item.title }}</span>
              <em v-if="item.meta != null">{{ item.meta }}</em>
            </button>
          </div>
        </nav>

        <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Content ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
        <div ref="content" class="c-manage__content">
          <div class="c-manage__inner">
            <header class="c-manage__head">
              <i aria-hidden="true" class="c-ms">{{ active.icon }}</i>
              <div>
                <h3>{{ active.title }}</h3>
                <p>{{ active.hint }}</p>
              </div>
            </header>

            <!-- One editor stays mounted so drafts survive section changes. -->
            <c-community-edit
              v-if="settings_opened"
              v-show="is_settings"
              :key="community.id"
              :community="community"
              :section="is_settings ? active.value : last_settings"
              modern
            ></c-community-edit>

            <c-access-controller
              v-if="active.value === 'moderators'"
              :key="community.id"
              :community="community"
              :shop="shop"
              modern
            ></c-access-controller>

            <c-bot-management
              v-if="active.value === 'telegram'"
              :key="community.id"
              :community="community"
              modern
            ></c-bot-management>
          </div>
        </div>
      </div>
    </div>
  </v-dialog>
</template>

<script lang="ts">
import CCommunityEdit from "../edit/CCommunityEdit.vue";
import CAccessController from "../access/controller/CAccessController.vue";
import CBotManagement from "../bot/management/CBotManagement.vue";

const SETTINGS = ["profile", "participation", "discovery", "rules"];

/**
 * Full-screen community tools for admins: settings, moderators and the
 * Telegram bot in one place, opened from the community bar's ⋯ menu.
 */
export default {
  name: "CCommunityManageDialog",
  components: { CCommunityEdit, CAccessController, CBotManagement },

  props: {
    modelValue: Boolean,
    community: { type: Object, required: true },
    shop: {},
    /** profile, participation, discovery, rules, moderators or telegram. */
    section: { type: String, default: "profile" },
  },
  emits: ["update:modelValue", "update:section"],

  data() {
    return {
      settings_opened: false,
      last_settings: "profile",
    };
  },

  computed: {
    groups() {
      const telegram = this.community.bots?.Telegram;
      const moderators = this.community.moderators_list;
      const modern = (key) => this.$t(`community.community.modern.${key}`);

      return [
        {
          title: modern("nav_community"),
          items: [
            { value: "profile", icon: "badge", title: modern("nav_profile") },
            {
              value: "participation",
              icon: "group",
              title: modern("nav_participation"),
            },
            {
              value: "discovery",
              icon: "travel_explore",
              title: modern("nav_discovery"),
            },
            { value: "rules", icon: "gavel", title: modern("nav_rules") },
          ],
        },
        {
          title: this.$t("community.page.manage_team"),
          items: [
            {
              value: "moderators",
              icon: "add_moderator",
              title: this.$t("community.commons.moderators"),
              hint: this.$t("community.page.moderators_subtitle"),
              meta: Array.isArray(moderators)
                ? this.numeralFormat(moderators.length, "0,0")
                : null,
            },
          ],
        },
        {
          title: this.$t("community.page.manage_integrations"),
          items: [
            {
              value: "telegram",
              icon: "send",
              title: this.$t("community.commons.bot"),
              hint: this.$t("community.page.bot_subtitle"),
              meta: this.$t(
                telegram?.enable && telegram?.channel
                  ? "community.page.on"
                  : "community.page.off",
              ),
            },
          ],
        },
      ];
    },
    active() {
      const items = this.groups.flatMap((group) => group.items);
      const item =
        items.find((entry) => entry.value === this.section) ?? items[0];
      return {
        ...item,
        hint: item.hint ?? this.$t(`community.page.manage_${item.value}_hint`),
      };
    },
    is_settings() {
      return SETTINGS.includes(this.active.value);
    },
  },

  watch: {
    "active.value": {
      handler(value) {
        if (!SETTINGS.includes(value)) return;
        this.settings_opened = true;
        this.last_settings = value;
      },
      immediate: true,
    },
  },

  methods: {
    select(value) {
      this.$emit("update:section", value);
      this.$refs.content?.scrollTo({ top: 0 });
    },
  },
};
</script>

<style lang="scss">
// Not scoped: the dialog content is teleported to the overlay container.
.c-manage-dialog {
  overflow: hidden;
  border-radius: 22px !important;
  box-shadow: 0 40px 90px -30px rgba(18, 16, 42, 0.45) !important;
}

.v-dialog--fullscreen .c-manage-dialog {
  border-radius: 0 !important;
}

.c-manage {
  display: flex;
  flex-direction: column;
  height: min(880px, calc(100dvh - 48px));
  background: #fff;

  .v-dialog--fullscreen & {
    height: 100dvh;
  }
}

// ━━━━━━━━━━━━━━━━━━ Header ━━━━━━━━━━━━━━━━━━
.c-manage__bar {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 12px;
  height: 68px;
  padding-inline: 20px 14px;
  border-bottom: 1px solid var(--cm-line-2);
}

.c-manage__avatar {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 38px;
  height: 38px;
  overflow: hidden;
  border-radius: 11px;
  background: var(--cm-indigo-soft);
  color: var(--cm-indigo);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.c-manage__identity {
  flex: 1 1 auto;
  min-width: 0;

  p {
    margin: 0;
    color: var(--cm-muted);
    font-size: 12px;
    font-weight: 500;
  }

  h2 {
    overflow: hidden;
    margin: 0;
    color: var(--cm-ink);
    font-size: 15.5px;
    font-weight: 650;
    line-height: 1.3;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.c-manage__close {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  color: var(--cm-ink-2);
  transition: background 0.15s ease;

  &:hover {
    background: var(--cm-cloud);
  }

  &:focus-visible {
    outline: 2px solid var(--cm-indigo);
    outline-offset: 2px;
  }
}

// ━━━━━━━━━━━━━━━━━━ Layout ━━━━━━━━━━━━━━━━━━
.c-manage__body {
  display: grid;
  flex: 1 1 auto;
  grid-template-columns: 248px minmax(0, 1fr);
  min-height: 0;
}

.c-manage__rail {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 18px 12px;
  overflow-y: auto;
  border-inline-end: 1px solid var(--cm-line-2);
}

.c-manage__caption {
  margin: 0 0 6px;
  padding-inline: 12px;
  color: var(--cm-muted);
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;

  .v-locale--is-rtl & {
    letter-spacing: 0;
  }
}

.c-manage__item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  height: 40px;
  padding-inline: 12px;
  border-radius: 10px;
  color: var(--cm-ink-2);
  font-size: 14px;
  font-weight: 500;
  text-align: start;
  transition:
    background 0.15s ease,
    color 0.15s ease;

  .c-ms {
    color: var(--cm-muted);
  }

  span {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  em {
    flex: 0 0 auto;
    padding: 1px 8px;
    border-radius: 999px;
    background: var(--cm-cloud);
    color: var(--cm-muted);
    font-size: 11.5px;
    font-style: normal;
    font-weight: 600;
  }

  &:hover {
    background: var(--cm-band);
    color: var(--cm-ink);
  }

  &:focus-visible {
    outline: 2px solid var(--cm-indigo);
    outline-offset: -2px;
  }

  &[aria-current="page"] {
    background: var(--cm-indigo-soft);
    color: var(--cm-indigo);
    font-weight: 600;

    .c-ms {
      color: var(--cm-indigo);
    }

    em {
      background: #fff;
      color: var(--cm-indigo);
    }
  }
}

.c-manage__content {
  min-height: 0;
  overflow-y: auto;
  background: var(--cm-band);
  // The shared modern forms read their canvas from this token.
  --sd-modern-canvas-color: var(--cm-band);
}

.c-manage__inner {
  width: 100%;
  max-width: 780px;
  margin-inline: auto;
  padding: 30px 32px 56px;
}

.c-manage__head {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  margin-bottom: 22px;

  > .c-ms {
    display: grid;
    flex: 0 0 auto;
    place-items: center;
    width: 42px;
    height: 42px;
    border: 1px solid var(--cm-line);
    border-radius: 12px;
    background: #fff;
    color: var(--cm-indigo);
  }

  h3 {
    margin: 0;
    color: var(--cm-ink);
    font-size: 20px;
    font-weight: 700;
    letter-spacing: -0.01em;
    line-height: 1.25;
  }

  p {
    margin: 4px 0 0;
    color: var(--cm-ink-2);
    font-size: 14px;
    line-height: 1.55;
  }
}

// The embedded forms bring their own outer spacing; the dialog sets it.
.c-manage__inner > .v-container {
  max-width: none;
  padding: 0;
}

// ━━━━━━━━━━━━━━━━━━ Phones ━━━━━━━━━━━━━━━━━━
@media (max-width: 860px) {
  .c-manage__body {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
  }

  .c-manage__rail {
    flex-direction: row;
    gap: 6px;
    padding: 10px 14px;
    overflow-x: auto;
    overflow-y: hidden;
    border-inline-end: 0;
    border-bottom: 1px solid var(--cm-line-2);
    scrollbar-width: none;
  }

  .c-manage__group {
    display: contents;
  }

  .c-manage__caption {
    display: none;
  }

  .c-manage__item {
    flex: 0 0 auto;
    width: auto;
    height: 36px;
    border: 1px solid var(--cm-line);
    border-radius: 999px;

    &[aria-current="page"] {
      border-color: var(--cm-indigo-line);
    }
  }

  .c-manage__inner {
    padding: 22px 16px 40px;
  }

  .c-manage__head h3 {
    font-size: 18px;
  }
}
</style>
