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
    :class="
      modern ? 'c-community-category' : 'v-container --add-extra-top-header'
    "
  >
    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Breadcrumb ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
    <c-breadcrumb
      v-model:show-edit="show_edit"
      v-model:show-report="show_report"
      :category="category"
      :class="{ 'mb-6 breadcrumb-max-w': !modern }"
      :community="community"
      :insights-days="insightsDays"
      :modern="modern"
      :shop="shop"
      has-edit
      has-report
      @update:insights-days="(d) => $emit('update:insightsDays', d)"
    ></c-breadcrumb>

    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Title ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
    <section v-if="modern" class="c-modern-hero -soft">
      <div class="c-modern-wrap c-community-category__mast">
        <div class="c-community-category__intro">
          <p class="c-modern-eyebrow">
            <span>{{ $t("community.page.category") }}</span>
            <span class="-line"></span>
            <b>{{ community.title }}</b>
          </p>
          <h1 class="c-modern-heading" dir="auto">{{ category.title }}</h1>
          <p v-if="category.desc" class="c-modern-lead" dir="auto">
            {{ category.desc }}
          </p>
          <div v-if="category.total_topics != null" class="c-modern-facts">
            <span
              ><i aria-hidden="true" class="c-ms -s18">topic</i
              ><b>{{ numeralFormat(category.total_topics, "0,0") }}</b>
              {{ $t("community.page.facts_topics") }}</span
            >
            <span v-if="category.total_posts != null"
              ><i aria-hidden="true" class="c-ms -s18">article</i
              ><b>{{ numeralFormat(category.total_posts, "0,0") }}</b>
              {{ $t("community.page.facts_posts") }}</span
            >
            <span v-if="category.total_comments != null"
              ><i aria-hidden="true" class="c-ms -s18">chat_bubble</i
              ><b>{{ numeralFormat(category.total_comments, "0,0") }}</b>
              {{ $t("community.page.facts_comments") }}</span
            >
          </div>
          <div
            v-if="can_add_topic || access.cross || show_login_cta"
            class="c-modern-actions"
          >
            <v-btn
              v-if="can_add_topic"
              class="c-modern-btn -primary"
              color="#4f46e5"
              variant="flat"
              @click="showAddTopic()"
              ><i aria-hidden="true" class="c-ms">add</i
              >{{ $t("community.topic.add_topic") }}
            </v-btn>
            <v-btn
              v-if="access.cross"
              :class="{ '-active': show_cross }"
              class="c-modern-btn -outline"
              variant="flat"
              @click="showCrossTopic()"
              ><i aria-hidden="true" class="c-ms">alt_route</i
              >{{ $t("community.topic.add_cross") }}
            </v-btn>
            <v-btn
              v-if="show_login_cta"
              class="c-modern-btn -primary"
              color="#4f46e5"
              variant="flat"
              @click="NeedLogin()"
              ><i aria-hidden="true" class="c-ms">login</i
              >{{ $t("global.actions.login_now") }}
            </v-btn>
          </div>
        </div>
        <div v-if="category.image" class="c-community-category__cover">
          <c-image-view
            :aspect-ratio="4 / 3"
            :src="getShopImagePath(category.image)"
            width="100%"
          ></c-image-view>
        </div>
      </div>
    </section>
    <v-expand-transition v-else>
      <div v-if="!show_edit && !show_report" class="c-max-w">
        <h1 class="mx-2 fadeIn">{{ category.title }}</h1>
        <p class="mx-2 fadeIn delay_200 mb-3">
          {{ category.desc.substring(0, more ? 256 : 80) }}
          <v-btn
            v-if="!more && category.desc.length > 80"
            icon
            size="small"
            variant="text"
            @click="more = true"
          >
            <v-icon>more_horiz</v-icon>
          </v-btn>
        </p>
      </div>
    </v-expand-transition>

    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Report ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->

    <v-expand-transition>
      <community-insights-section
        v-if="modern && show_report"
        :days="insightsDays"
        :subtitle="category.title"
        :title="$t('community.page.category_insights')"
      >
        <c-category-analytics
          :category-id="category.id"
          :community="community"
          :period-days="insightsDays"
          modern
          @busy="(v) => $emit('busy', v)"
        ></c-category-analytics>
      </community-insights-section>
      <div v-else-if="show_report">
        <c-category-analytics
          :category-id="category.id"
          :community="community"
          @busy="(v) => $emit('busy', v)"
        ></c-category-analytics>
      </div>
    </v-expand-transition>

    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Edit ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
    <v-expand-transition>
      <component
        :is="modern ? 'community-panel-section' : 'div'"
        v-if="show_edit"
        v-bind="
          modern
            ? {
                title: $t('community.page.edit_category'),
                icon: 'edit',
                card: true,
              }
            : { class: 'c-max-w' }
        "
        @close="show_edit = false"
      >
        <div>
          <c-category-edit
            ref="editor"
            v-model:category="category"
            :class="{ 'pointer-event-none': !access.admin }"
            :community="community"
            :modern="modern"
            @update:category="
              (cat) => {
                show_edit = false;
                AddOrUpdateItemByID(categories, cat);
              }
            "
          ></c-category-edit>

          <s-widget-buttons v-if="access.admin" auto-fixed-position>
            <v-btn
              :loading="busy_edit"
              color="primary"
              size="x-large"
              variant="elevated"
              @click="
                $refs.editor.save((val) => {
                  busy_edit = val;
                })
              "
            >
              <v-icon start>save</v-icon>
              {{ $t("global.actions.save") }}
            </v-btn>
          </s-widget-buttons>

          <div class="text-end py-5">
            <v-btn
              class="m-2"
              color="red"
              variant="text"
              @click="show_critic = !show_critic"
            >
              <v-icon class="me-1" size="small">warning</v-icon>
              {{ $t("global.commons.critical_zone") }}
            </v-btn>
          </div>
          <v-expand-transition>
            <div v-if="show_critic">
              <div class="widget-box mb-5">
                <h2>
                  <v-icon class="me-1" size="small">warning</v-icon>
                  {{ $t("global.commons.critical_zone") }}
                </h2>
                <v-list-subheader>
                  {{ $t("community.category.remove_msg") }}
                </v-list-subheader>

                <u-smart-verify
                  v-model="check_delete"
                  :true-description="
                    $t('community.category.delete_dialog.message')
                  "
                  class="my-3"
                  color="red"
                  false-gray
                  true-title="Verify delete category"
                >
                </u-smart-verify>

                <div class="widget-buttons">
                  <v-btn
                    :class="{ disabled: !check_delete }"
                    :loading="busy_delete"
                    color="red"
                    size="x-large"
                    variant="flat"
                    @click="removeCategory()"
                  >
                    <v-icon class="me-1">delete</v-icon>
                    {{ $t("global.actions.delete") }}
                  </v-btn>
                </div>
              </div>
            </div>
          </v-expand-transition>
        </div>
      </component>
    </v-expand-transition>

    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Add topic ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->

    <template v-if="can_add_topic">
      <div v-if="!modern" class="c-container -force-rounded p-3">
        <div
          :class="{ '-hover': !show_new_post }"
          class="c-widget d-flex text-black pp usn"
          @click="showAddTopic()"
        >
          <v-avatar :size="64" tile>
            <v-icon color="success" size="48">add</v-icon>
          </v-avatar>
          <div
            class="ms-2 px-2 flex-grow-1 py-2 overflow-hidden d-flex flex-column"
          >
            <b class="d-block text-uppercase"
              >{{ $t("community.topic.add_topic") }}
            </b>
            <p class="d-block m-0">
              {{ $t("community.topic.add_topic_desc") }}
            </p>
            <div class="d-flex text-subtitle-2 mt-2">
              <v-spacer></v-spacer>
              {{ $t("community.topic.can_create") }}:
              <b class="text-blue mx-1">
                <v-icon v-if="category.restrict" color="red" size="x-small"
                  >lock
                </v-icon>
                {{
                  category.restrict
                    ? $t("community.stage_level.PRIVATE")
                    : $t(stage_level.name)
                }}</b
              >
            </div>
          </div>
        </div>
      </div>

      <v-expand-transition>
        <component
          :is="modern ? 'community-panel-section' : 'div'"
          v-show="show_new_post && (modern || !show_report)"
          v-bind="
            modern
              ? {
                  title: $t('community.topic.add_topic'),
                  subtitle: $t('community.topic.add_topic_desc'),
                  icon: 'add_comment',
                }
              : { class: 'c-max-w' }
          "
          @close="show_new_post = false"
        >
          <c-post-editor
            :category="category"
            :class="{ 'c-modern-embedded': modern }"
            :community="community"
            topic-mode
            @add:topic="
              (topic) =>
                $router.push({
                  name: window.$community.routes.COMMUNITY_TOPIC_PAGE,
                  params: {
                    category_id: category.id,
                    category_slug: Slugify.apply(category.title),

                    topic_id: topic.id,
                    topic_slug: Slugify.apply(topic.title),
                  },
                })
            "
          ></c-post-editor>
        </component>
      </v-expand-transition>
    </template>

    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Show login to create topic! ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
    <div
      v-else-if="!modern && show_login_cta"
      class="d-flex flex-column mx-auto c-max-w p-3 mb-6"
    >
      <v-btn
        class="ma-auto"
        color="blue"
        rounded
        size="x-large"
        variant="flat"
        @click="NeedLogin()"
        ><span class="me-2 text-h4">👋</span>
        <div class="text-start">
          {{ $t("global.actions.login_now") }}
          <small class="d-block text-white">{{
            $t("community.commons.login_msg")
          }}</small>
        </div>
      </v-btn>
    </div>

    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Cross topic ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->

    <template v-if="access.cross">
      <div v-if="!modern" class="c-container -force-rounded p-3">
        <div
          :class="{ '-hover': !show_cross }"
          class="c-widget d-flex text-black pp usn"
          @click="showCrossTopic()"
        >
          <v-avatar :size="64" tile>
            <v-icon color="success" size="48">alt_route</v-icon>
          </v-avatar>
          <div
            class="ms-2 px-2 flex-grow-1 py-2 overflow-hidden d-flex flex-column"
          >
            <b class="d-block text-uppercase"
              >{{ $t("community.topic.add_cross") }}
            </b>
            <p class="d-block m-0">
              {{ $t("community.topic.add_cross_desc") }}
            </p>
            <div class="d-flex text-subtitle-2 mt-2">
              <v-spacer></v-spacer>
              {{ $t("community.topic.can_create") }}:
              <b class="text-blue mx-1"
                >{{ $t("community.topic.admins_moderators") }}
              </b>
            </div>
          </div>
        </div>
      </div>

      <v-expand-transition>
        <component
          :is="modern ? 'community-panel-section' : 'div'"
          v-if="show_cross"
          v-bind="
            modern
              ? { title: $t('community.topic.add_cross'), icon: 'alt_route' }
              : {}
          "
          @close="show_cross = false"
        >
          <div class="c-container -force-rounded p-3">
            <div class="c-widget p-3">
              <p class="mb-3">
                You can incorporate topics from other communities into this one
                and initiate a new fork of a thread. The original community must
                permit the crossing of topics.
              </p>
              <div
                v-if="cross_preview"
                :class="{ 'flex-column': $vuetify.display.xs }"
                class="d-flex"
              >
                <c-image-view
                  :height="$vuetify.display.xs ? '140px' : 'auto'"
                  :min-height="$vuetify.display.xs ? undefined : 200"
                  :src="getShopImagePath(cross_preview.image)"
                  :width="$vuetify.display.xs ? '100%' : 200"
                  class="rounded-18px"
                ></c-image-view>
                <div class="ps-3 pe-2 mt-4 text-justify overflow-hidden">
                  <h2>{{ cross_preview.title }}</h2>
                  <p class="single-line">{{ cross_preview.desc }}</p>

                  <p class="m-0 text-subtitle-2">
                    <v-avatar class="me-1" size="24"
                      ><img
                        :src="getShopImagePath(cross_preview.community.image)"
                    /></v-avatar>
                    {{ cross_preview.community.title }}
                  </p>
                </div>
              </div>

              <v-text-field
                v-model="cross_topic_id"
                :loading="busy_pre"
                class="mt-4"
                label="Cross topic code"
                placeholder="XXX/XXX"
                variant="solo"
                @blur="fetchCrossPreview"
                @keydown.enter="fetchCrossPreview"
                clearable
              ></v-text-field>

              <s-widget-buttons>
                <v-btn
                  :class="{ disabled: !cross_preview }"
                  :loading="busy_cross"
                  size="x-large"
                  color="primary"
                  variant="elevated"
                  @click="crossTopic"
                  prepend-icon="add_box"
                >
                  <div>
                    <div>Add topic</div>
                    <div v-if="cross_preview?.title" class="small mt-1">
                      {{ cross_preview.title }}
                    </div>
                  </div>
                </v-btn>
              </s-widget-buttons>
            </div>
          </div>
        </component>
      </v-expand-transition>
    </template>

    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Topics (modern) ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
    <section v-if="modern" class="c-modern-band">
      <div class="c-modern-wrap c-community-category__layout">
        <div class="c-community-category__main">
          <nav
            :aria-label="$t('community.commons.categories')"
            class="c-community-category__rail"
          >
            <router-link
              v-for="item in categories"
              :key="item.id"
              :class="{ '-current': item.id === category.id }"
              :to="{
                name: window.$community.routes.COMMUNITY_CATEGORY_PAGE,
                params: {
                  category_id: item.id,
                  category_slug: Slugify.apply(item.title),
                },
              }"
              >{{ item.title }}</router-link
            >
          </nav>

          <p class="c-community-category__note">
            <i aria-hidden="true" class="c-ms">{{
              can_add_topic ? "info" : "lock"
            }}</i>
            <span>{{
              can_add_topic
                ? $t("community.topic.add_topic_desc")
                : $t("community.page.topics_restricted")
            }}</span>
          </p>

          <div class="c-community-category__list-head">
            <h2>{{ $t("community.commons.topics") }}</h2>
            <span>{{ $t("community.page.latest_activity") }}</span>
          </div>

          <div class="c-community-category__list">
            <community-topic-card
              v-for="(topic, i) in topics"
              :key="topic.id"
              :community="community"
              :show-report="show_report"
              :style="{ 'animation-delay': 50 * (i % itemsPerPage) + 'ms' }"
              :topic="topic"
              class="fadeInUp"
              modern
            ></community-topic-card>
          </div>

          <p v-if="!busy && !topics.length" class="c-community-category__empty">
            {{ $t("community.page.no_topics") }}
          </p>

          <!-- Auto load more -->
          <div
            v-if="has_more"
            v-intersect.quiet="
              (isIntersecting) => {
                if (isIntersecting) fetchTopics(page + 1);
              }
            "
            class="c-community-category__more"
          >
            <u-loading-ellipsis v-if="busy" css-mode light></u-loading-ellipsis>
          </div>
        </div>

        <aside class="c-community-category__side">
          <div class="c-modern-pane">
            <h3>{{ $t("community.page.posting_here") }}</h3>
            <div class="c-modern-pane__row">
              <span>{{ $t("community.page.start_topics") }}</span>
              <b>{{
                category.restrict
                  ? $t("community.topic.admins_moderators")
                  : stage_level
                    ? $t(stage_level.name)
                    : "-"
              }}</b>
            </div>
            <div v-if="category.cross != null" class="c-modern-pane__row">
              <span>{{ $t("community.page.cross_topics") }}</span>
              <b>{{
                category.cross
                  ? $t("community.page.allowed")
                  : $t("community.page.not_allowed")
              }}</b>
            </div>
          </div>

          <nav
            :aria-label="$t('community.commons.categories')"
            class="c-modern-pane c-community-category__nav"
          >
            <h3>{{ $t("community.commons.categories") }}</h3>
            <router-link
              v-for="item in categories"
              :key="item.id"
              :class="{ '-current': item.id === category.id }"
              :to="{
                name: window.$community.routes.COMMUNITY_CATEGORY_PAGE,
                params: {
                  category_id: item.id,
                  category_slug: Slugify.apply(item.title),
                },
              }"
            >
              <v-avatar rounded="lg" size="28">
                <v-img
                  v-if="item.image"
                  :src="getShopImagePath(item.image)"
                  cover
                ></v-img>
                <i v-else aria-hidden="true" class="c-ms -s16">folder_open</i>
              </v-avatar>
              <span>{{ item.title }}</span>
            </router-link>
          </nav>
        </aside>
      </div>
    </section>

    <v-container v-else class="c-max-w">
      <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Topics ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->

      <v-row align="start" justify="center">
        <!-- Topic -->

        <community-topic-card
          v-for="(topic, i) in topics"
          :key="topic.id"
          :community="community"
          :show-report="show_report"
          :style="{ 'animation-delay': 50 * (i % itemsPerPage) + 'ms' }"
          :topic="topic"
          class="fadeInUp"
        ></community-topic-card>

        <!-- Auto load more -->

        <v-col
          v-if="has_more"
          v-intersect.quiet="
            (isIntersecting, entries, observer) => {
              if (isIntersecting) fetchTopics(page + 1);
            }
          "
          cols="12"
          style="height: 50vh"
        >
          <u-loading-ellipsis v-if="busy" css-mode light></u-loading-ellipsis>
        </v-col>
      </v-row>
    </v-container>
  </div>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

import CBreadcrumb from "../../../community/breadcrumb/CBreadcrumb.vue";
import CommunityTopicCard from "../../../community/topic/CommunityTopicCard.vue";
import CPostEditor from "../../../community/post/editor/CPostEditor.vue";
import CCategoryEdit from "../../../community/category/edit/CCategoryEdit.vue";
import CCategoryAnalytics from "../../../community/category/analytics/CCategoryAnalytics.vue";
import CImageView from "../../../community/image/view/CImageView.vue";
import USmartVerify from "../../../ui/smart/verify/USmartVerify.vue";
import SWidgetButtons from "../../../ui/widget/buttons/SWidgetButtons.vue";
import { Community } from "@selldone/core-js";
import ULoadingEllipsis from "@selldone/components-vue/ui/loading/ellipsis/ULoadingEllipsis.vue";
import AuthMixin from "@selldone/components-vue/mixin/auth/AuthMixin.ts";
import { Slugify } from "@selldone/core-js/utils/slugify/slugify.ts";
import CommunityInsightsSection from "../../statistics/CommunityInsightsSection.vue";
import CommunityPanelSection from "../../layout/CommunityPanelSection.vue";

export default {
  name: "CommunityCategoryPage",
  mixins: [AuthMixin],

  components: {
    CommunityPanelSection,
    CommunityInsightsSection,
    ULoadingEllipsis,
    SWidgetButtons,
    USmartVerify,
    CImageView,
    CCategoryAnalytics,
    CCategoryEdit,
    CPostEditor,
    CommunityTopicCard,
    CBreadcrumb,
  },
  props: {
    shop: {},
    community: {
      required: true,
      type: Object,
    },
    categories: {
      required: true,
      type: Array,
    },

    /** Modern official design (set by CLayout). */
    modern: Boolean,
    /** Modern: admin Insights switch kept by CLayout across pages. */
    insights: Boolean,
    /** Modern: Insights period in days (kept by CLayout). */
    insightsDays: {
      type: Number,
      default: 7,
    },
  },

  data() {
    return {
      Slugify: Slugify,

      more: false, // Show all description

      //----------------------------------
      category: null,

      //----------------------------------
      topics: [],
      has_more: false,
      itemsPerPage: 10,

      //----------------------------------

      busy: false,

      page: 1,

      search: "",
      filter: "posts",
      //---------------------------------
      show_new_post: false,

      show_edit: false,
      show_report: false,

      busy_edit: false,
      busy_delete: false,
      show_critic: false,
      check_delete: false,

      //---------------------------------
      show_cross: false,
      cross_topic_id: null,
      busy_pre: false,
      cross_preview: null,
      busy_cross: false,
    };
  },

  computed: {
    stage_level() {
      return (
        this.community.stage && Community.StageLevels[this.community.stage]
      );
    },
    access() {
      return this.community.access;
    },
    can_add_topic() {
      return (
        this.access.topic &&
        (!this.category.restrict || this.access.admin || this.access.moderator)
      );
    },
    show_login_cta() {
      return (
        !this.can_add_topic &&
        !this.USER() &&
        !this.category.restrict &&
        this.category.stage !== "PUBLIC"
      );
    },
  },
  watch: {
    show_report(value) {
      if (this.modern) this.$emit("update:insights", value);
    },
    "$route.query"(query) {
      // Set page by query if exist:
      this.page = parseInt(this.$route.query.page ? this.$route.query.page : 1);
      this.search = this.$route.query.search ? this.$route.query.search : "";

      this.topics = [];
      this.fetchTopics(1);
    },
  },

  created() {
    // Try to pre load category data:
    this.category = this.categories.find(
      (c) => c.id === parseInt(this.$route.params.category_id),
    );

    this.search = this.$route.query.search ? this.$route.query.search : "";

    if (this.modern && this.access.admin) this.show_report = this.insights;

    this.fetchTopics(1);
  },
  mounted() {},

  methods: {
    //――――――――――――――――――――――― Topics ―――――――――――――――――――――――

    fetchTopics(page) {
      if (this.busy) return; // Prevent multiple fetching!

      this.busy = true;
      this.$emit("busy", true);

      this.page = page;

      axios
        .get(
          window.CAPI.GET_COMMUNITY_CATEGORY_TOPICS(
            this.community.id,
            this.$route.params.category_id,
          ),
          {
            params: {
              offset: (this.page - 1) * this.itemsPerPage,
              limit: this.itemsPerPage,

              sortDesc: true,
              sortBy: "updated_at",

              search: this.search,
            },
          },
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
            return;
          }

          this.topics.push(...data.topics);
          this.has_more = data.more;
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy = false;
          this.$emit("busy", false);
        });
    },

    //――――――――――――――――――――――― New topic ―――――――――――――――――――――――

    showAddTopic() {
      this.show_new_post = !this.show_new_post;
      this.show_cross = false;
    },

    //――――――――――――――――――――――― Cross topic ―――――――――――――――――――――――

    showCrossTopic() {
      this.show_cross = !this.show_cross;
      this.show_new_post = false;
    },

    fetchCrossPreview() {
      if (!this.cross_topic_id) {
        this.cross_preview = null;
        return;
      }

      const arr = this.cross_topic_id.split("/");
      // console.log("arr", arr);
      if (arr.length !== 2) {
        this.cross_preview = null;
        return;
      }

      let community_id = parseInt(arr[0]);
      let topic_id = parseInt(arr[1]);
      if (!community_id || !topic_id) {
        this.cross_preview = null;
        return;
      }

      // Check no change:
      if (
        this.cross_preview &&
        this.cross_preview.community_id === community_id &&
        this.cross_preview.id === topic_id
      ) {
        return;
      }

      this.cross_preview = null;

      this.busy_pre = true;

      axios
        .get(window.CAPI.GET_COMMUNITY_TOPIC_PREVIEW(community_id, topic_id))
        .then(({ data }) => {
          if (!data.error) {
            this.cross_preview = data.topic;
          } else {
            NotificationService.showErrorAlert(null, data.error_msg);
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_pre = false;
        });
    },

    crossTopic() {
      if (!this.cross_preview) return;

      this.busy_cross = true;

      axios
        .post(window.CAPI.POST_COMMUNITY_TOPIC_CROSS(this.community.id), {
          category_id: this.category.id,
          cross_community_id: this.cross_preview.community_id,
          cross_topic_id: this.cross_preview.id,
        })
        .then(({ data }) => {
          if (!data.error) {
            const topic = data.topic;

            this.$router.push({
              name: window.$community.routes.COMMUNITY_TOPIC_PAGE,
              params: {
                category_id: this.category.id,
                category_slug: Slugify.apply(this.category.title),

                topic_id: topic.id,
                topic_slug: Slugify.apply(topic.title),
              },
            });
          } else {
            NotificationService.showErrorAlert(null, data.error_msg);
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_cross = false;
        });
    },

    //――――――――――――――――――――――― Remove category ―――――――――――――――――――――――
    removeCategory() {
      NotificationService.openDangerAlert(
        this.$t("community.category.delete_dialog.title"),
        this.$t("community.category.delete_dialog.message"),
        this.$t("community.category.delete_dialog.actions"),
        () => {
          this.busy_delete = true;
          axios
            .delete(
              window.CAPI.DELETE_COMMUNITY_EDIT_CATEGORY(
                this.community.id,
                this.category.id,
              ),
            )
            .then(({ data }) => {
              if (!data.error) {
                NotificationService.showSuccessAlert(
                  "Remove category",
                  this.category.title + " has been removed successfully!",
                );
                this.DeleteItemByID(this.categories, this.category.id);
                this.$router.push({ name: "CommunityHomePage" });
              } else {
                NotificationService.showErrorAlert(null, data.error_msg);
              }
            })
            .catch((error) => {
              NotificationService.showLaravelError(error);
            })
            .finally(() => {
              this.busy_delete = false;
            });
        },
      );
    },
  },
};
</script>

<style lang="scss" scoped>
// ━━━━━━━━━━━━━━━━━━ Modern ━━━━━━━━━━━━━━━━━━
.c-community-category__mast {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(260px, 380px);
  align-items: center;
  gap: 48px;

  @media (max-width: 960px) {
    grid-template-columns: minmax(0, 1fr);
    gap: 24px;
  }
}

.c-community-category__cover {
  padding: 8px;
  border-radius: 26px;
  background: #fff;
  box-shadow:
    0 24px 50px -26px rgba(18, 16, 42, 0.4),
    0 0 0 1px var(--cm-line-2);

  :deep(.v-img) {
    border-radius: 20px;
  }

  @media (max-width: 960px) {
    display: none;
  }
}

.c-community-category__layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  align-items: start;
  gap: 44px;

  @media (max-width: 1024px) {
    grid-template-columns: minmax(0, 1fr);
  }
}

.c-community-category__main {
  min-width: 0;
}

// Phone and tablet: categories as a horizontal rail (the side panel is hidden).
.c-community-category__rail {
  display: none;
  gap: 8px;
  margin-bottom: 18px;
  overflow-x: auto;
  padding-bottom: 4px;
  scrollbar-width: thin;

  a {
    display: inline-flex;
    flex: none;
    align-items: center;
    min-height: 36px;
    padding-inline: 14px;
    border: 1px solid var(--cm-line);
    border-radius: 999px;
    color: var(--cm-ink-2);
    font-size: 13px;
    font-weight: 500;
    text-decoration: none;

    &.-current {
      border-color: var(--cm-indigo-line);
      background: var(--cm-indigo-soft);
      color: var(--cm-indigo);
    }
  }

  @media (max-width: 1024px) {
    display: flex;
  }
}

.c-community-category__note {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin: 0 0 22px;
  padding: 12px 14px;
  border: 1px solid var(--cm-line-2);
  border-radius: 14px;
  background: var(--cm-band);
  color: var(--cm-ink-2);
  font-size: 13.5px;
  line-height: 1.55;

  .c-ms {
    color: var(--cm-ink-2);
  }
}

.c-community-category__list-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin: 0 2px 14px;
  color: var(--cm-muted);
  font-size: 13px;

  h2 {
    margin: 0;
    color: var(--cm-ink);
    font-size: 18px;
    font-weight: 700;
    letter-spacing: -0.015em;
  }
}

.c-community-category__list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.c-community-category__empty {
  padding: 32px 16px;
  color: var(--cm-muted);
  text-align: center;
}

.c-community-category__more {
  min-height: 30vh;
}

.c-community-category__side {
  position: sticky;
  top: calc(var(--cm-header) + 80px);
  display: flex;
  flex-direction: column;
  gap: 16px;

  @media (max-width: 1024px) {
    display: none;
  }
}

.c-community-category__nav {
  a {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-inline: -10px;
    padding: 7px 10px;
    border-radius: 10px;
    color: var(--cm-ink-2);
    font-size: 14px;
    text-decoration: none;

    .v-avatar {
      background: var(--cm-cloud);
      color: var(--cm-ink-2);
    }

    span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    &:hover {
      background: var(--cm-cloud);
      color: var(--cm-ink);
    }

    &.-current {
      background: var(--cm-indigo-soft);
      color: var(--cm-indigo);
      font-weight: 600;
    }
  }
}

.v-locale--is-rtl .c-community-category__list-head h2 {
  letter-spacing: 0;
}
</style>
