<!--
  - Copyright (c) 2023-2024. Selldone® Business OS™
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
  <div
    :class="modern ? 'c-community-home' : 'v-container --add-extra-top-header'"
  >
    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Breadcrumb ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
    <c-breadcrumb
      v-model:show-bot="show_bot"
      v-model:show-edit="show_edit"
      v-model:show-report="show_report"
      :class="{ 'mb-6 breadcrumb-max-w': !modern }"
      :community="community"
      :has-search="false"
      :insights-days="insightsDays"
      :modern="modern"
      :shop="shop"
      has-bot
      @update:insights-days="(d) => $emit('update:insightsDays', d)"
      has-edit
      has-report
    ></c-breadcrumb>
    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Bot ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
    <!-- Modern opens the bot and the community settings in the bar's manage dialog. -->
    <v-expand-transition>
      <div v-if="!modern && show_bot">
        <c-bot-management :community="community"></c-bot-management>
      </div>
    </v-expand-transition>

    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Title ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
    <section v-if="modern" class="c-modern-hero">
      <div class="c-modern-wrap c-community-home__hero">
        <div class="c-community-home__intro">
          <p class="c-modern-eyebrow">
            <span>{{ "@" + community.name }}</span>
            <span class="-line"></span>
            <b>{{ $t("community.page.community") }}</b>
          </p>
          <h1 class="c-modern-display">
            {{ title_parts.head }}
            <span v-if="title_parts.tail">{{ title_parts.tail }}</span>
          </h1>
          <p v-if="community.desc" class="c-modern-lead" dir="auto">
            {{ community.desc }}
          </p>
          <div class="c-modern-facts">
            <span
              ><i aria-hidden="true" class="c-ms -s18">folder_open</i
              ><b>{{ numeralFormat(categories.length, "0,0") }}</b>
              {{ $t("community.page.facts_categories") }}</span
            >
            <span v-if="community.total_topics != null"
              ><i aria-hidden="true" class="c-ms -s18">topic</i
              ><b>{{ numeralFormat(community.total_topics, "0,0") }}</b>
              {{ $t("community.page.facts_topics") }}</span
            >
            <span v-if="community.total_posts != null"
              ><i aria-hidden="true" class="c-ms -s18">article</i
              ><b>{{ numeralFormat(community.total_posts, "0,0") }}</b>
              {{ $t("community.page.facts_posts") }}</span
            >
            <span v-if="community.total_comments != null"
              ><i aria-hidden="true" class="c-ms -s18">chat_bubble</i
              ><b>{{ numeralFormat(community.total_comments, "0,0") }}</b>
              {{ $t("community.page.facts_comments") }}</span
            >
          </div>
        </div>
        <div class="c-community-home__find">
          <button
            class="c-community-home__search"
            type="button"
            @click="openSearch()"
          >
            <i aria-hidden="true" class="c-ms -s24">search</i>
            <span>{{ $t("community.page.search_placeholder") }}</span>
            <kbd>/</kbd>
          </button>
          <div v-if="USER()" class="c-community-home__links">
            <router-link :to="{ name: 'CommunityFeedPage' }"
              ><i aria-hidden="true" class="c-ms -s18">explore</i
              >{{ $t("community.commons.explore") }}</router-link
            >
            <router-link :to="{ name: 'CommunityMyCommentsPage' }"
              ><i aria-hidden="true" class="c-ms -s18">question_answer</i
              >{{ $t("community.page.your_comments") }}</router-link
            >
          </div>
        </div>
      </div>
    </section>
    <v-expand-transition v-else>
      <c-header
        v-if="!show_edit && !show_report"
        :desc="community.desc"
        :subtitle="'@' + community.name"
        :title="community.title"
      >
      </c-header>
    </v-expand-transition>

    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Report ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->

    <v-expand-transition>
      <community-insights-section
        v-if="modern && access.admin && show_report"
        :days="insightsDays"
        :subtitle="$t('community.page.pulse_subtitle')"
        :title="$t('community.page.pulse_title')"
      >
        <community-insights-panel
          :loading="!communityTimeSeries"
          :time-series="communityTimeSeries"
          level="community"
        ></community-insights-panel>
      </community-insights-section>
      <div v-else-if="!modern && access.admin" v-show="show_report">
        <community-statistic
          :community="community"
          :timeSeries="communityTimeSeries"
          style="margin-bottom: 5vh"
        ></community-statistic>
      </div>
    </v-expand-transition>

    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Edit ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
    <v-expand-transition>
      <div v-if="!modern && access.admin && show_edit" class="c-max-w">
        <c-community-edit
          :community="community"
          @update:community="
            (val) => {
              $emit('update:community', val);
              show_edit = false;
            }
          "
        ></c-community-edit>
      </div>
    </v-expand-transition>

    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Categories ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->

    <section v-if="modern" class="c-modern-band">
      <div class="c-modern-wrap">
        <header class="c-modern-section-head">
          <div>
            <h2>{{ $t("community.commons.categories") }}</h2>
            <p>{{ $t("community.page.categories_subtitle") }}</p>
          </div>
        </header>

        <div class="c-community-home__grid">
          <c-category-card
            v-for="(category, i) in categories"
            :key="category.id"
            :category="category"
            :days="insights_days"
            :show-report="show_report"
            :style="{ 'animation-delay': 50 * (i % 12) + 'ms' }"
            class="fadeInUp"
            modern
          ></c-category-card>

          <!-- Add category -->
          <div v-if="access.admin" class="c-modern-tray">
            <button
              class="c-community-home__add"
              type="button"
              @click="showAddCategory()"
            >
              <span class="c-community-home__add-icon"
                ><i aria-hidden="true" class="c-ms -s24">add</i></span
              >
              <span>
                <b>{{ $t("community.category.add_new") }}</b>
                <small>{{ $t("community.category.add_new_msg") }}</small>
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>

    <v-row v-else align="stretch" justify="start">
      <v-col
        v-for="(category, i) in categories"
        :key="category.id"
        :style="{ 'animation-delay': 50 * (i % 12) + 'ms' }"
        class="fadeInUp"
        cols="12"
        lg="3"
        md="4"
        sm="6"
      >
        <c-category-card
          :category="category"
          :showReport="show_report"
          class="min-h-100"
        ></c-category-card>
      </v-col>
      <!-- -------------------- Add Card ------------------------ -->

      <v-col
        v-if="access.admin"
        key="add"
        :style="{ 'animation-delay': 50 * (6 % 12) + 'ms' }"
        class="fadeInUp"
        cols="12"
        lg="3"
        md="4"
        sm="6"
      >
        <div class="c-container -force-rounded pa-2 pa-sm-3">
          <v-card class="c-widget -hover" @click="showAddCategory()">
            <v-icon class="d-block text-center m-3" color="success" size="48"
              >add
            </v-icon>
            <v-card-title>{{ $t("community.category.add_new") }}</v-card-title>
            <v-card-subtitle style="min-height: 60px">
              {{ $t("community.category.add_new_msg") }}
            </v-card-subtitle>
          </v-card>
        </div>
      </v-col>
    </v-row>

    <!-- -------------------- Add category dialog ------------------------ -->
    <v-dialog
      v-model="dialog_add"
      fullscreen
      scrollable
      transition="dialog-bottom-transition"
    >
      <v-card class="text-start">
        <v-card-title>
          <v-icon class="me-1">folder_open</v-icon>
          {{ $t("community.category.add_new") }}
        </v-card-title>
        <v-card-subtitle
          >{{ $t("community.category.add_new_msg") }}
        </v-card-subtitle>
        <v-card-text
          :class="{ 'sd-modern-widget c-community-home__dialog-form': modern }"
        >
          <c-category-edit
            v-if="dialog_add"
            ref="editor"
            :community="community"
            :modern="modern"
            @add="
              (cat) => {
                AddOrUpdateItemByID(categories, cat);
                dialog_add = false;
              }
            "
          ></c-category-edit>
        </v-card-text>
        <v-card-actions>
          <div class="widget-buttons">
            <v-btn size="x-large" variant="text" @click="dialog_add = false">
              <v-icon start>close</v-icon>
              {{ $t("global.actions.close") }}
            </v-btn>
            <v-btn
              :loading="busy_add"
              color="primary"
              size="x-large"
              variant="flat"
              @click="
                $refs.editor.save((val) => {
                  busy_add = val;
                })
              "
            >
              <v-icon class="me-1">add </v-icon>
              {{ $t("global.actions.add") }}
            </v-btn>
          </div>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script lang="ts">
import CBreadcrumb from "../../../community/breadcrumb/CBreadcrumb.vue";
import CCategoryCard from "../../../community/category/card/CCategoryCard.vue";
import CommunityStatistic from "../../statistic/CommunityStatistic.vue";
import CCommunityEdit from "../../edit/CCommunityEdit.vue";
import CCategoryEdit from "../../../community/category/edit/CCategoryEdit.vue";
import CHeader from "../../header/CHeader.vue";
import CBotManagement from "../../bot/management/CBotManagement.vue";
import CommunityInsightsSection from "../../statistics/CommunityInsightsSection.vue";
import CommunityInsightsPanel from "../../statistics/CommunityInsightsPanel.vue";
import { EventBus } from "@selldone/components-vue/utils/events/EventBus.ts";

export default {
  name: "CommunityHomePage",
  components: {
    CommunityInsightsPanel,
    CommunityInsightsSection,
    CBotManagement,
    CHeader,
    CCategoryEdit,
    CCommunityEdit,
    CommunityStatistic,
    CCategoryCard,
    CBreadcrumb,
  },
  props: {
    shop: {},
    community: { required: true, type: Object },
    communityTimeSeries: {},
    categories: { required: true, type: Array },
    data: {},

    moderator: {
      default: false,
    },

    /** Modern official design (set by CLayout). */
    modern: Boolean,
    /** Modern: admin Insights switch kept by CLayout across pages. */
    insights: Boolean,
    /** Modern: Insights period in days (CLayout refetches the community data). */
    insightsDays: {
      type: Number,
      default: 7,
    },
  },

  data() {
    return {
      show_report: false,
      show_edit: false,
      show_bot: false,

      //----------------------------------

      dialog_add: false,
      busy_add: false,
    };
  },

  computed: {
    access() {
      return this.community.access;
    },
    // Modern hero: accent the words after the first one.
    title_parts() {
      const words = (this.community.title || "").trim().split(/\s+/);
      return { head: words[0] || "", tail: words.slice(1).join(" ") };
    },
    insights_days() {
      return this.communityTimeSeries?.days || 7;
    },
  },
  watch: {
    show_report(value) {
      if (this.modern) this.$emit("update:insights", value);
    },
  },

  created() {
    if (this.modern && this.access?.admin) this.show_report = this.insights;
  },
  mounted() {},

  methods: {
    //――――――――――――――――――――――― New category ―――――――――――――――――――――――

    showAddCategory() {
      this.dialog_add = true;
    },

    openSearch() {
      EventBus.$emit("community:open-search"); // Handled by the modern CLayout.
    },
  },
};
</script>

<style lang="scss" scoped>
// ━━━━━━━━━━━━━━━━━━ Modern ━━━━━━━━━━━━━━━━━━
.c-community-home__hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(320px, 420px);
  align-items: end;
  gap: 48px;

  @media (max-width: 960px) {
    grid-template-columns: minmax(0, 1fr);
    gap: 24px;
  }
}

.c-community-home__search {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  height: 56px;
  padding-inline: 20px;
  border: 1px solid var(--cm-line);
  border-radius: 999px;
  background: #fff;
  box-shadow: 0 12px 30px -18px rgba(79, 70, 229, 0.45);
  color: var(--cm-muted);
  font-size: 15px;
  text-align: start;

  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .c-ms {
    color: var(--cm-ink-2);
  }

  kbd {
    margin-inline-start: auto;
    padding: 3px 8px;
    border: 1px solid var(--cm-line);
    border-radius: 8px;
    background: #fff;
    color: var(--cm-muted);
    font: 600 12px/1.3 inherit;
    box-shadow: none;
  }

  &:hover {
    border-color: var(--cm-indigo-line);
  }
}

.c-community-home__links {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;

  a {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 36px;
    padding-inline: 14px;
    border: 1px solid var(--cm-line);
    border-radius: 999px;
    background: #fff;
    color: var(--cm-ink-2);
    font-size: 13.5px;
    font-weight: 500;
    text-decoration: none;

    &:hover {
      border-color: var(--cm-indigo-line);
      color: var(--cm-indigo);
    }
  }
}

.c-community-home__grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px;

  @media (max-width: 1100px) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  @media (max-width: 840px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (max-width: 560px) {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }
}

.c-community-home__add {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: flex-end;
  gap: 12px;
  width: 100%;
  height: 100%;
  min-height: 280px;
  padding: 22px;
  border: 1.5px dashed #cdc8de;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.55);
  color: var(--cm-ink-2);
  text-align: start;

  b {
    display: block;
    color: var(--cm-ink);
    font-size: 16.5px;
  }

  small {
    color: var(--cm-muted);
    font-size: 13px;
  }

  &:hover {
    border-color: var(--cm-indigo);
    background: #fff;
  }

  @media (max-width: 560px) {
    flex-direction: row;
    align-items: center;
    min-height: 0;
    padding: 14px;
  }
}

.c-community-home__dialog-form {
  max-width: 808px;
  margin: 8px auto 24px;
}

.c-community-home__add-icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 46px;
  height: 46px;
  border-radius: 14px;
  background: var(--cm-indigo-soft);
  color: var(--cm-indigo);
}
</style>
