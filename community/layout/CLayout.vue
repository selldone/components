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
  <div
    :class="modern ? 'c-modern' : 'overflow-hidden'"
    class="text-start min-height-100vh"
  >
    <!-- Loading -->
    <u-loading-progress v-if="busy"></u-loading-progress>

    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Modern search (opened from the community bar or hero) ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->

    <section
      v-if="modern && in_search"
      :aria-label="$t('global.commons.search')"
      class="c-layout-search"
    >
      <div class="c-modern-wrap -narrow c-layout-search__row">
        <v-text-field
          v-model="search"
          :loading="busy_search"
          :placeholder="$t('community.page.search_placeholder')"
          autofocus
          class="c-layout-search__field"
          flat
          hide-details
          rounded
          single-line
          variant="solo"
          @keydown.enter="searchPosts(1)"
          @keydown.esc="closeSearch()"
        >
          <template v-slot:prepend-inner>
            <i aria-hidden="true" class="c-ms">search</i>
          </template>
        </v-text-field>
        <v-btn
          :aria-label="$t('global.actions.close')"
          icon
          variant="text"
          @click="closeSearch()"
        >
          <i aria-hidden="true" class="c-ms">close</i>
          <v-tooltip activator="parent" location="top">
            {{ $t("global.actions.close") }}
          </v-tooltip>
        </v-btn>
      </div>
    </section>

    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Header ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->

    <div
      v-if="!modern"
      :class="{ 'justify-center': in_search, 'justify-end': !in_search }"
      class="d-flex p-2"
    >
      <v-text-field
        v-model="search"
        :class="{
          'search-e c-widget -no-radius': in_search,
          'search-n': !in_search,
        }"
        :loading="busy_search"
        :placeholder="$t('global.commons.search')"
        append-inner-icon="search"
        clearable
        flat
        hide-details
        rounded
        single-line
        variant="solo"
        @blur="focus = false"
        @focus="focus = true"
        @keydown.enter="searchPosts(1)"
      >
      </v-text-field>
    </div>

    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Main view ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->

    <v-fade-transition>
      <router-view v-if="community" v-show="!in_search" v-slot="{ Component }">
        <!-- Modern pages link between categories, so re-create the page per path. -->
        <component
          :is="Component"
          :key="modern ? $route.path : undefined"
          v-model:categories="categories"
          v-model:community="community"
          :communityTimeSeries="community_timeseries"
          :data="data"
          :shop="shop"
          :modern="modern"
          :insights="insights"
          :insights-days="days"
          @update:insights="(val) => (insights = val)"
          @update:insights-days="(val) => fetchCallback(0, val)"
          @busy="(val) => (busy = val)"
        ></component>
      </router-view>
    </v-fade-transition>

    <v-container
      v-if="in_search"
      :class="{ 'c-modern-wrap -narrow c-layout-search__results': modern }"
    >
      <router-link
        v-for="(post, i) in posts"
        :key="post.id"
        :to="{
          name: window.$community.routes.COMMUNITY_TOPIC_PAGE,
          params: {
            category_id: post.topic.category.id,
            category_slug: Slugify.apply(post.topic.category.title),
            topic_id: post.topic.id,
            topic_slug: Slugify.apply(post.topic.title),
          },
        }"
        style="color: #111"
        @click="
          search = null;
          search_open = false;
        "
      >
        <c-post-widget
          :community="community"
          :post="post"
          :shop="shop"
          :style="{ 'animation-delay': 50 * (i % itemsPerPage) + 'ms' }"
          :topic="post.topic"
          class="fadeInUp"
          simple-mode
        ></c-post-widget>
      </router-link>
    </v-container>

    <div style="min-height: 5vh"></div>

    <template v-if="community">
      <!-- Profile view -->
      <community-user-profile-dialog
        :community="community"
      ></community-user-profile-dialog>

      <!-- Share view -->
      <community-share-dialog :community="community"></community-share-dialog>

      <!-- Post Reactions view -->
      <community-post-reactions-dialog
        :community="community"
      ></community-post-reactions-dialog>

      <!-- Post Insights view -->
      <community-post-insights-dialog
        :community="community"
      ></community-post-insights-dialog>

      <!-- Post Actions Menu view -->
      <community-post-actions-menu
        :community="community"
        :shop="shop"
      ></community-post-actions-menu>

      <!-- Comment Actions Menu view -->
      <community-comment-actions-menu
        :community="community"
      ></community-comment-actions-menu>

      <!-- Comment Post Reports Dialog -->
      <community-post-reports-dialog
        :community="community"
      ></community-post-reports-dialog>

      <!-- Comment Post Reports Dialog -->
      <community-comment-reports-dialog
        :community="community"
      ></community-comment-reports-dialog>

      <!-- Comment Analytics -->
      <community-analytics :community="community"></community-analytics>
    </template>
  </div>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

import CommunityUserProfileDialog from "../../community/global/CommunityUserProfileDialog.vue";
import CommunityShareDialog from "../../community/global/CommunityShareDialog.vue";
import CommunityPostReactionsDialog from "../../community/global/CommunityPostReactionsDialog.vue";
import CommunityPostInsightsDialog from "../../community/global/CommunityPostInsightsDialog.vue";
import CommunityPostActionsMenu from "../../community/global/CommunityPostActionsMenu.vue";
import CommunityCommentActionsMenu from "../../community/global/CommunityCommentActionsMenu.vue";
import CommunityPostReportsDialog from "../../community/global/CommunityPostReportsDialog.vue";
import CommunityAnalytics from "../../community/global/CommunityAnalytics.vue";
import CommunityCommentReportsDialog from "../../community/global/CommunityCommentReportsDialog.vue";
import { TimeSeries } from "@selldone/core-js/timeserie/TimeSeries";
import CPostWidget from "../post/widget/CPostWidget.vue";
import { debounce } from "lodash-es";
import { Slugify } from "@selldone/core-js/utils/slugify/slugify.ts";
import { EventBus } from "@selldone/components-vue/utils/events/EventBus.ts";
import { loadCommunityIcons } from "../style/CommunityIcons.ts";

export default {
  name: "CLayout",
  components: {
    CPostWidget,
    CommunityCommentReportsDialog,
    CommunityAnalytics,
    CommunityPostReportsDialog,
    CommunityCommentActionsMenu,
    CommunityPostActionsMenu,
    CommunityPostInsightsDialog,
    CommunityPostReactionsDialog,
    CommunityShareDialog,
    CommunityUserProfileDialog,
  },
  props: {
    shop: {},
    /** Modern official design (edge-to-edge bands, community bar, inline insights). */
    modern: Boolean,
  },
  data() {
    return {
      Slugify: Slugify,

      community: null,
      community_timeseries: null,
      categories: null,
      data: null,

      focus: false,
      search_open: false, // Modern: search panel opened from the bar or hero
      insights: false, // Modern: admin Insights switch, kept across community pages

      busy: false,

      search: "",
      filter: "posts",

      // ---------------------
      offset: 0,
      days: 7,

      //--------------------
      page: 1,
      busy_search: false,
      itemsPerPage: 10,
      posts: [],
      last_search: null,
    };
  },

  computed: {
    in_search() {
      if (this.modern) return this.search_open || !!this.search;
      return this.focus || this.search;
    },
  },
  watch: {
    search: debounce(function (newVal, oldVal) {
      if (!newVal && !oldVal) return;
      this.searchPosts(1);
    }, 1500),
  },

  created() {
    this.search = this.$route.query.search ? this.$route.query.search : "";
    if (this.$route.query.hashtag) {
      this.search = "#" + this.$route.query.hashtag;
    }
    this.fetchCommunity();

    if (this.modern) {
      loadCommunityIcons();
      EventBus.$on("community:open-search", this.openSearch);
      document.addEventListener("keydown", this.onSlashKey);
    }
  },
  mounted() {},
  beforeUnmount() {
    EventBus.$off("community:open-search", this.openSearch);
    document.removeEventListener("keydown", this.onSlashKey);
  },

  methods: {
    openSearch() {
      this.search_open = true;
      window.scrollTo({ top: 0 });
    },
    // "/" opens search, unless the visitor is typing somewhere.
    onSlashKey(event) {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey)
        return;
      const target = event.target;
      if (target?.closest?.("input, textarea, select, [contenteditable]"))
        return;
      event.preventDefault();
      this.openSearch();
    },
    closeSearch() {
      this.search = "";
      this.search_open = false;
      this.last_search = null;
    },

    fetchCallback: function (offset, days) {
      if (this.offset === offset && this.days === days) return; // No change!

      this.offset = offset;
      this.days = days;

      this.fetchCommunity();
    },

    fetchCommunity() {
      this.busy = true;

      const handleSuccessResponse = ({ community, categories, data }) => {
        this.community = community;

        if (this.search) {
          this.searchPosts(1);
        }

        this.categories = categories;
        this.data = data;
        // Statistics:
        if (data) {
          this.community_timeseries = new TimeSeries(
            data,
            "Community Data",
            this.offset,
            this.days,
          );

          // Register fetch callback (Use to refresh by change time span)
          this.community_timeseries.fetch = this.fetchCallback;
        }
      };

      window.$community
        .getInfo(
          window.$community.getCommunityID(this.shop),
          this.offset,
          this.days,
        )
        .cache(handleSuccessResponse)
        .then(handleSuccessResponse)
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })

        .finally(() => {
          this.busy = false;
        });
    },

    //――――――――――――――――――――――― SearchPosts ―――――――――――――――――――――――

    searchPosts(page) {
      if (
        this.busy_search ||
        !this.community?.id ||
        !this.search ||
        (this.last_search && this.last_search === this.search)
      )
        return; // Prevent multiple fetching!

      this.busy_search = true;

      this.page = page;

      if (page === 1) {
        // Reset values:
        this.posts = [];
        this.has_more = false;
      }

      this.last_search = this.search;

      const handleSuccessResponse = ({ posts, more }) => {
        this.posts.push(...posts);
        this.has_more = more;
      };

      window.$community.post
        .optimize(60)
        .searchPosts(this.community.id, this.offset, this.limit, this.search)
        .cache(handleSuccessResponse)
        .then(handleSuccessResponse)
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_search = false;
        });
    },
  },
};
</script>

<style lang="scss" scoped>
.search-n,
.search-e {
  transition: all 0.8s ease;
}

.search-n {
  max-width: 250px;
}

.search-e {
  max-width: 480px;
  margin: 4vh auto;
}

// Modern search panel: sits below the fixed official header.
.c-layout-search {
  margin-top: var(--cm-header);
  padding-block: 40px 12px;
  border-bottom: 1px solid var(--cm-line);
  background:
    radial-gradient(circle at 14% 0%, rgba(37, 99, 235, 0.08), transparent 36%),
    linear-gradient(180deg, #f9f8ff, #fff);

  &__row {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  &__field {
    flex: 1 1 auto;

    :deep(.v-field) {
      min-height: 56px;
      border: 1px solid var(--cm-line);
      box-shadow: 0 12px 30px -18px rgba(79, 70, 229, 0.45);
    }
  }

  &__results {
    padding-block: 24px 48px;
  }
}
</style>
