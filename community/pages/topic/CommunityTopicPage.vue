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
    :class="[
      modern ? 'c-community-topic' : 'v-container --add-extra-top-header',
      { 'opx-active': opx_active },
    ]"
    :style="modern ? null : 'margin-bottom: 20vh'"
  >
    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Breadcrumb ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
    <c-breadcrumb
      ref="breadcrumb"
      v-model:show-edit="show_edit"
      v-model:show-report="show_report"
      :category="category"
      :class="
        modern ? null : ['breadcrumb-max-w -extended', { 'mb-12': !has_cross }]
      "
      :community="community"
      :insights-days="insightsDays"
      :modern="modern"
      :post="target_post"
      :shop="shop"
      :topic="topic"
      has-edit
      has-report
      @update:insights-days="(d) => $emit('update:insightsDays', d)"
    ></c-breadcrumb>

    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Masthead (modern) ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
    <section v-if="modern && topic" class="c-modern-hero -soft">
      <div class="c-modern-wrap c-community-topic__mast">
        <p class="c-modern-eyebrow">
          <span>{{ $t("community.commons.topic") }}</span>
          <span class="-line"></span>
          <b v-if="category">{{ category.title }}</b>
        </p>
        <div
          v-if="topic.pin || topic.trend || topic.private"
          class="c-community-topic__badges"
        >
          <span v-if="topic.pin" class="c-modern-badge -pin"
            ><i aria-hidden="true" class="c-ms -s14">push_pin</i
            >{{ $t("community.page.pinned") }}</span
          >
          <span v-if="topic.trend" class="c-modern-badge -trend"
            ><i aria-hidden="true" class="c-ms -s14">trending_up</i
            >{{ $t("community.commons.trend") }}</span
          >
          <span v-if="topic.private" class="c-modern-badge -private"
            ><i aria-hidden="true" class="c-ms -s14">lock</i
            >{{ $t("community.commons.private") }}</span
          >
        </div>
        <h1 class="c-modern-heading" dir="auto">{{ topic.title }}</h1>
        <div class="c-community-topic__meta">
          <div v-if="question?.profile" class="c-community-topic__by">
            <v-avatar class="avatar-gradient -thin" size="40">
              <v-img :src="getUserAvatar(question.user_id)" />
            </v-avatar>
            <div>
              <b>{{ question.profile.name }}</b>
              <small>{{
                $t("community.page.started", {
                  time: getFromNowString(question.created_at),
                })
              }}</small>
            </div>
          </div>
          <span v-if="topic.total_posts != null" class="c-community-topic__stat"
            ><i aria-hidden="true" class="c-ms -s18">article</i
            ><b>{{ numeralFormat(topic.total_posts, "0,0") }}</b>
            {{ $t("community.page.facts_posts") }}</span
          >
          <span
            v-if="topic.total_comments != null"
            class="c-community-topic__stat"
            ><i aria-hidden="true" class="c-ms -s18">chat_bubble</i
            ><b>{{ numeralFormat(topic.total_comments, "0,0") }}</b>
            {{ $t("community.page.facts_comments") }}</span
          >
          <u-dense-circles-users
            v-if="topic.contributors?.length"
            :ids="topic.contributors"
            :size="28"
          ></u-dense-circles-users>
        </div>
        <div class="c-modern-actions">
          <v-btn
            v-if="USER()"
            :class="{ '-active': following }"
            class="c-modern-btn -outline"
            variant="flat"
            @click="$refs.breadcrumb?.toggleNotify()"
            ><i
              :class="{ '-fill': following }"
              aria-hidden="true"
              class="c-ms"
              >{{ following ? "notifications_active" : "notifications" }}</i
            >{{
              following
                ? $t("community.commons.following_action")
                : $t("community.commons.follow_action")
            }}
          </v-btn>
          <v-btn
            v-if="question"
            class="c-modern-btn -outline"
            variant="flat"
            @click="shareTopic"
            ><i aria-hidden="true" class="c-ms">share</i
            >{{ $t("community.commons.share") }}
          </v-btn>
          <v-btn
            v-if="USER()"
            class="c-modern-btn -outline"
            variant="flat"
            @click="openRules()"
            ><i aria-hidden="true" class="c-ms">gavel</i
            >{{ $t("community.commons.rules") }}
          </v-btn>
        </div>
      </div>
    </section>

    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Edit ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
    <v-expand-transition>
      <component
        :is="modern ? 'community-panel-section' : 'div'"
        v-if="show_edit"
        v-bind="
          modern
            ? { title: $t('community.page.edit_topic'), icon: 'edit' }
            : { class: 'c-max-w' }
        "
        @close="show_edit = false"
      >
        <div>
          <c-post-editor
            :category="category"
            :class="{ 'c-modern-embedded': modern }"
            :community="community"
            :post="topic.question"
            :topic="topic"
            class="border-top-thick -blue"
            topic-mode
            @update:topic="
              (val) => {
                Object.assign(topic, val);
                show_edit = false;
              }
            "
          ></c-post-editor>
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
                  {{ $t("community.topic.remove_msg") }}
                </v-list-subheader>
                <div class="widget-buttons">
                  <v-btn
                    :loading="busy_delete"
                    color="red"
                    size="x-large"
                    variant="flat"
                    @click="removeTopic()"
                  >
                    <v-icon class="me-1">delete</v-icon>
                    {{ $t("community.topic.remove") }}
                  </v-btn>
                </div>
              </div>
            </div>
          </v-expand-transition>
        </div>
      </component>
    </v-expand-transition>

    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Report ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->

    <v-expand-transition>
      <community-insights-section
        v-if="modern && show_report && topic"
        :days="insightsDays"
        :subtitle="topic.title"
        :title="$t('community.page.topic_insights')"
      >
        <community-topic-statistic
          :community="community"
          :period-days="insightsDays"
          :topic-id="topic.id"
          modern
          @busy="(v) => $emit('busy', v)"
        ></community-topic-statistic>
      </community-insights-section>
      <div v-else-if="!modern && show_report">
        <community-topic-statistic
          :community="community"
          :topic-id="topic.id"
          @busy="(v) => $emit('busy', v)"
        ></community-topic-statistic>
      </div>
    </v-expand-transition>

    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Cross ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->

    <community-cross-topics
      v-if="has_cross && !modern"
      :community="community"
      :topic="topic"
      class="mb-3 fadeIn c-max-w"
    ></community-cross-topics>

    <!-- Modern: reading column + topic panel. Classic: centered column (same DOM as v-container/v-row). -->
    <div :class="modern ? 'c-modern-band' : 'v-container c-max-w'">
      <div
        :class="
          modern
            ? 'c-modern-wrap c-community-topic__layout'
            : 'v-row align-start justify-center'
        "
      >
        <nav
          v-if="modern"
          :aria-label="$t('community.page.topic_actions')"
          class="c-community-topic__rail"
        >
          <template v-if="question">
            <button
              :aria-pressed="question.action?.reaction ? 'true' : 'false'"
              :title="$t('community.commons.like')"
              type="button"
              @click="$refs.question_widget?.setReaction('LIKE')"
            >
              <i
                :class="{ '-fill': question.action?.reaction }"
                aria-hidden="true"
                class="c-ms -s24"
                >thumb_up</i
              >
              <span>{{ numeralFormat(question_reactions, "0.[0]a") }}</span>
            </button>
            <button
              :title="$t('community.commons.comment')"
              type="button"
              @click="openQuestionComments"
            >
              <i aria-hidden="true" class="c-ms -s24">chat_bubble</i>
              <span>{{
                numeralFormat(question.total_comments || 0, "0.[0]a")
              }}</span>
            </button>
            <hr />
            <button
              :title="$t('community.commons.share')"
              type="button"
              @click="shareTopic"
            >
              <i aria-hidden="true" class="c-ms -s24">share</i>
            </button>
          </template>
        </nav>

        <div
          :class="{ 'c-community-topic__main c-modern-embedded': modern }"
          :style="modern ? null : 'display: contents'"
        >
          <template v-if="topic">
            <!-- Modern: topics shared with other communities, above the main post -->
            <community-cross-topics
              v-if="modern && has_cross"
              :community="community"
              :topic="topic"
              modern
            ></community-cross-topics>

            <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Main post ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->

            <c-post-widget
              v-if="topic.question"
              ref="question_widget"
              :community="community"
              :post="topic.question"
              :shop="shop"
              :modern="modern"
              :show-insights="modern && show_report"
              :topic="topic"
              class="fadeIn"
              question
              @delete="
                ({ post, topic_removed }) => {
                  topic.question = null;
                  if (topic_removed)
                    $router.push({
                      name: window.$community.routes.COMMUNITY_CATEGORY_PAGE,
                    });
                }
              "
            ></c-post-widget>
            <v-col v-else class="c-container" cols="12">
              <div class="c-widget bg-white px-4 py-3">
                <small>{{ $t("community.commons.topic") }}</small>
                <h1>
                  {{ topic.title }}
                </h1>

                <v-alert
                  border="start"
                  class="mt-4"
                  color="red"
                  density="compact"
                  type="error"
                  >{{ $t("community.topic.main_post_removed_msg") }}
                </v-alert>
              </div>
            </v-col>

            <!-- Subscription -->

            <community-topic-subscribe
              v-if="topic.subscription"
              :community="community"
              :topic="topic"
            ></community-topic-subscribe>

            <!-- New post -->

            <c-post-editor
              :category="category"
              :community="community"
              :topic="topic"
              can-product
              can-voice
              @add:post="
                (post) => AddOrUpdateItemByID(posts, post, 'id', false)
              "
            ></c-post-editor>

            <!-- filter -->
            <c-posts-filter
              v-model:filter="filter"
              v-model:opx-active="opx_active"
              v-model:search="search"
              :loadingSort="busy_posts && page === 1"
              :modern="modern"
              @update:sort="setSort"
            ></c-posts-filter>

            <!-- posts > part 1 -->

            <template v-if="posts.length">
              <c-post-widget
                v-for="(post, i) in posts.slice(0, follow_index)"
                :key="post.id"
                :community="community"
                :post="post"
                :modern="modern"
                :shop="shop"
                :show-insights="modern && show_report"
                :style="{ 'animation-delay': 50 * (i % itemsPerPage) + 'ms' }"
                :topic="topic"
                class="fadeInUp"
                @delete="
                  ({ post, topic_removed }) => {
                    DeleteItemByID(posts, post.id);
                    if (topic_removed)
                      $router.push({
                        name: window.$community.routes.COMMUNITY_CATEGORY_PAGE,
                      });
                  }
                "
              ></c-post-widget>

              <!-- following suggestion -->

              <community-follow-suggestion
                v-if="has_suggestion"
                :community="community"
                :style="{ 'animation-delay': 50 * follow_index + 'ms' }"
                class="fadeInUp"
              ></community-follow-suggestion>

              <!-- posts > part 2 -->

              <c-post-widget
                v-for="(post, i) in posts.slice(follow_index, posts.length)"
                :key="post.id"
                :community="community"
                :post="post"
                :modern="modern"
                :shop="shop"
                :show-insights="modern && show_report"
                :style="{
                  'animation-delay':
                    50 * ((i + follow_index) % itemsPerPage) + 'ms',
                }"
                :topic="topic"
                class="fadeInUp"
                @delete="
                  ({ post, topic_removed }) => {
                    DeleteItemByID(posts, post.id);
                    if (topic_removed)
                      $router.push({
                        name: window.$community.routes.COMMUNITY_CATEGORY_PAGE,
                      });
                  }
                "
              ></c-post-widget>

              <!-- Auto load more -->

              <v-col
                v-if="has_more"
                v-intersect.quiet="
                  (isIntersecting) => {
                    if (isIntersecting) fetchPosts(page + 1, false);
                  }
                "
                cols="12"
                style="height: 50vh"
              >
                <u-loading-ellipsis
                  v-if="busy_posts"
                  css-mode
                  light
                ></u-loading-ellipsis>
              </v-col>
            </template>

            <!-- Keep space bottom -->
            <v-col
              v-else-if="busy_posts"
              cols="12"
              style="height: 80vh"
            ></v-col>
          </template>
        </div>
        <aside v-if="modern && topic" class="c-community-topic__side">
          <div class="c-modern-pane">
            <h3>{{ $t("community.page.about_topic") }}</h3>
            <div v-if="category" class="c-modern-pane__row">
              <span>{{ $t("community.page.category") }}</span>
              <b>{{ category.title }}</b>
            </div>
            <div v-if="question" class="c-modern-pane__row">
              <span>{{ $t("community.page.started_label") }}</span>
              <b>{{ getFromNowString(question.created_at) }}</b>
            </div>
            <div v-if="topic.total_posts != null" class="c-modern-pane__row">
              <span>{{ $t("community.commons.posts") }}</span>
              <b>{{ numeralFormat(topic.total_posts, "0,0") }}</b>
            </div>
            <div v-if="topic.total_comments != null" class="c-modern-pane__row">
              <span>{{ $t("community.commons.comments") }}</span>
              <b>{{ numeralFormat(topic.total_comments, "0,0") }}</b>
            </div>
            <div v-if="topic.contributors?.length" class="c-modern-pane__row">
              <span>{{ $t("community.page.contributors") }}</span>
              <b>{{ numeralFormat(topic.contributors.length, "0,0") }}</b>
            </div>
            <div v-if="topic.total_notifies != null" class="c-modern-pane__row">
              <span>{{ $t("community.page.following") }}</span>
              <b>{{ numeralFormat(topic.total_notifies, "0,0") }}</b>
            </div>
          </div>
        </aside>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

import CPostWidget from "../../post/widget/CPostWidget.vue";
import CPostEditor from "../../../community/post/editor/CPostEditor.vue";
import CPostsFilter from "../../../community/post/filter/CPostsFilter.vue";
import CBreadcrumb from "../../../community/breadcrumb/CBreadcrumb.vue";
import CommunityCrossTopics from "../../../community/topic/CommunityCrossTopics.vue";
import CommunityTopicSubscribe from "../../../community/topic/CommunityTopicSubscribe.vue";
import CommunityFollowSuggestion from "../../../community/users/CommunityFollowSuggestion.vue";
import CommunityTopicStatistic from "../../../community/topic/CommunityTopicStatistic.vue";
import { debounce } from "lodash-es";
import ScrollHelper from "@selldone/core-js/utils/scroll/ScrollHelper";
import ULoadingEllipsis from "@selldone/components-vue/ui/loading/ellipsis/ULoadingEllipsis.vue";
import CommunityMixin from "@selldone/components-vue/mixin/community/CommunityMixin.ts";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import CommunityInsightsSection from "../../statistics/CommunityInsightsSection.vue";
import CommunityPanelSection from "../../layout/CommunityPanelSection.vue";
import UDenseCirclesUsers from "../../../ui/dense-circles/users/UDenseCirclesUsers.vue";

export default {
  name: "CommunityTopicPage",
  mixins: [CommunityMixin, DateMixin],
  components: {
    CommunityPanelSection,
    UDenseCirclesUsers,
    CommunityInsightsSection,
    ULoadingEllipsis,
    CommunityTopicStatistic,
    CommunityFollowSuggestion,
    CommunityTopicSubscribe,

    CommunityCrossTopics,
    CBreadcrumb,
    CPostsFilter,
    CPostEditor,
    CPostWidget,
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
      category: null,
      topic: null,

      show_edit: false,
      //----------------------------------
      busy_posts: false,
      posts: [],
      page: 1,
      itemsPerPage: 10,
      has_more: false,
      //----------------------------------

      busy: false,

      search: "",
      filter: "posts",
      opx_active: false,

      sortBy: "created_at",
      sortDesc: true,

      follow_index: 3,

      show_report: false,

      //---------------------------------
      busy_delete: false,
      show_critic: false,
    };
  },

  computed: {
    access() {
      return this.community.access;
    },
    question() {
      return this.topic && this.topic.question;
    },
    following() {
      return !!this.topic?.action?.notify;
    },
    question_reactions() {
      const q = this.question || {};
      return (
        (q.likes || 0) +
        (q.smiles || 0) +
        (q.claps || 0) +
        (q.ideas || 0) +
        (q.disagrees || 0)
      );
    },

    community_config() {
      return this.$store.getters.getCommunityConfiguration;
    },
    show_deletes() {
      return this.community_config && this.community_config.show_deletes;
    },
    has_cross() {
      return this.topic && this.topic.cross;
    },

    has_suggestion() {
      return true;
    },
    target_post() {
      const query_post_id = parseInt(this.$route.query.post);
      if (!query_post_id) return null;
      // 1. try to find it in main topic:
      if (
        this.topic &&
        this.topic.question &&
        this.topic.question.id === query_post_id
      )
        return this.topic.question;
      // 2. Try to find it in posts:
      return this.posts && this.posts.find((p) => p.id === query_post_id);
    },
  },
  watch: {
    show_report(value) {
      if (this.modern) this.$emit("update:insights", value);
    },
    "$route.query"(query) {
      // Set page by query if existed:
      this.page = parseInt(this.$route.query.page ? this.$route.query.page : 1);
      this.search = this.$route.query.search ? this.$route.query.search : "";

      this.fetchTopic();
    },

    show_deletes() {
      this.fetchPosts(1, false);
    },

    filter() {
      this.fetchPosts(1, false);
    },

    search: debounce(function (newVal, oldVal) {
      if (!newVal && !oldVal) return;
      this.fetchPosts(1, false);
    }, 1500),
  },

  created() {
    this.follow_index = this.has_suggestion
      ? Math.round(Math.random() * 3) + 1
      : 0;

    // Try to pre load category data:
    this.category = this.categories.find(
      (c) => c.id === parseInt(this.$route.params.category_id),
    );

    this.search = this.$route.query.search ? this.$route.query.search : "";

    if (this.modern && this.access.admin) this.show_report = this.insights;

    this.fetchTopic();
  },
  mounted() {},

  methods: {
    refreshData() {
      this.fetchTopic();
    },
    //――――――――――――――――――――――― Modern topic actions ―――――――――――――――――――――――
    shareTopic(event) {
      this.showCommunitySharePost(
        event.currentTarget,
        this.shop,
        this.topic,
        this.question,
      );
    },
    openRules() {
      if (this.$refs.breadcrumb) this.$refs.breadcrumb.dialog_rule = true;
    },
    openQuestionComments() {
      if (this.$refs.question_widget)
        this.$refs.question_widget.show_comments = true;
      this.ScrollToPost(this.question.id);
    },
    //――――――――――――――――――――――― Sort ―――――――――――――――――――――――

    setSort({ sortBy, sortDesc }) {
      this.sortBy = sortBy;
      this.sortDesc = sortDesc;

      this.fetchPosts(1, false);
    },
    //――――――――――――――――――――――― Topic ―――――――――――――――――――――――

    fetchTopic() {
      this.busy = true;
      this.$emit("busy", true);

      // Fix comment link in topic (main topic post):
      const query_post_id = this.$route.query.post;
      const query_comment_id = query_post_id && this.$route.query.comment;

      axios
        .get(
          window.CAPI.GET_COMMUNITY_TOPIC_INFO(
            this.community.id,
            this.$route.params.topic_id,
          ),
          {
            params: {
              //-----------------------
              post_id: query_post_id,
              comment_id: query_comment_id,
              //-----------------------
            },
          },
        )
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
            return;
          }

          this.posts = [];
          this.has_more = false;

          this.topic = data.topic;

          // Signal to first post impression: (Not fire on first load)
          this.onCommunityPostImpression(this.topic, this.topic.question);

          this.fetchPosts(1, false);
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy = false;
          this.$emit("busy", false);
        });
    },

    //――――――――――――――――――――――― Posts ―――――――――――――――――――――――

    fetchPosts(page, scroll = false) {
      if (this.busy_posts) return; // Prevent multiple fetching!

      this.busy_posts = true;
      this.$emit("busy", true);

      const query_post_id = this.$route.query.post;
      const query_comment_id = query_post_id && this.$route.query.comment;

      this.page = page;

      if (page === 1) {
        // Reset values:
        this.posts = [];
        this.has_more = false;
      }

      axios
        .get(
          window.CAPI.GET_COMMUNITY_TOPIC_POSTS(
            this.community.id,
            this.$route.params.topic_id,
          ),
          {
            params: {
              //-----------------------
              post_id: query_post_id,
              comment_id: query_comment_id,
              //-----------------------
              filter: this.filter,

              sortBy: this.sortBy,
              sortDesc: this.sortDesc,

              offset: (this.page - 1) * this.itemsPerPage,
              limit: this.itemsPerPage,

              search: this.search,

              deletes: this.show_deletes, // Show deletes posts
            },
          },
        )
        .then(({ data }) => {
          if (data?.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
            return;
          }
          if (!Array.isArray(data?.posts)) {
            NotificationService.showErrorAlert(
              null,
              this.$t("global.notification.error_message"),
            );
            return;
          }
          this.posts.push(...data.posts);
          this.has_more = data.more;

          // Scroll to target:
          if (scroll)
            this.$nextTick(() => {
              if (query_comment_id) {
                this.ScrollToComment(query_comment_id);
              } else if (query_post_id) {
                this.ScrollToPost(query_post_id);
              }
            });
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_posts = false;
          this.$emit("busy", false);
        });
    },
    //――――――――――――――――――――――― Scroll ―――――――――――――――――――――――
    ScrollToPost(post_id) {
      ScrollHelper.scrollToElement("#post-" + post_id, 250, "smooth");
    },
    ScrollToComment(comment_id) {
      ScrollHelper.scrollToElement("#comment-" + comment_id, 250, "smooth");
    },
    //――――――――――――――――――――――― Remove topic ―――――――――――――――――――――――
    removeTopic() {
      NotificationService.openDangerAlert(
        this.$t("community.topic.delete_dialog.title"),
        this.$t("community.topic.delete_dialog.message"),
        this.$t("community.topic.delete_dialog.actions"),
        () => {
          this.busy_delete = true;
          axios
            .delete(
              window.CAPI.DELETE_COMMUNITY_TOPIC(
                this.community.id,
                this.topic.id,
              ),
            )
            .then(({ data }) => {
              if (!data.error) {
                this.$router.push({
                  name: window.$community.routes.COMMUNITY_CATEGORY_PAGE,
                });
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
.c-community-topic__mast {
  max-width: 1200px;

  > * {
    max-width: 880px;
  }
}

.c-community-topic__badges {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 14px;
}

.c-community-topic__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 20px;
  margin-top: 22px;
  color: var(--cm-ink-2);
  font-size: 14px;
}

.c-community-topic__by {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-inline-end: 20px;
  border-inline-end: 1px solid var(--cm-line);

  b {
    display: block;
    color: var(--cm-ink);
    font-size: 14.5px;
    font-weight: 650;
  }

  small {
    color: var(--cm-muted);
    font-size: 12.5px;
  }

  @media (max-width: 600px) {
    width: 100%;
    padding-inline-end: 0;
    border-inline-end: 0;
  }
}

.c-community-topic__stat {
  display: inline-flex;
  align-items: center;
  gap: 6px;

  .c-ms {
    color: var(--cm-muted);
  }

  b {
    color: var(--cm-ink);
    font-variant-numeric: tabular-nums;
  }
}

.c-community-topic__layout {
  display: grid;
  grid-template-columns: 56px minmax(0, 720px) 280px;
  align-items: start;
  justify-content: center;
  gap: 32px;

  @media (max-width: 1100px) {
    grid-template-columns: minmax(0, 720px);
  }
}

// Mockup rail: quick actions on the main post.
.c-community-topic__rail {
  position: sticky;
  top: calc(var(--cm-header) + 80px);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;

  button {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    width: 52px;
    padding: 8px 0 6px;
    border-radius: 14px;
    color: var(--cm-ink-2);
    font-size: 11.5px;
    font-variant-numeric: tabular-nums;
    font-weight: 600;

    &:hover {
      background: var(--cm-cloud);
      color: var(--cm-ink);
    }

    &[aria-pressed="true"] {
      color: var(--cm-indigo);
    }
  }

  hr {
    width: 24px;
    margin: 2px 0;
    border: 0;
    border-top: 1px solid var(--cm-line);
  }

  @media (max-width: 1100px) {
    display: none;
  }
}

.c-community-topic__main {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.c-community-topic__side {
  position: sticky;
  top: calc(var(--cm-header) + 80px);

  @media (max-width: 1100px) {
    display: none;
  }
}
</style>
