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
      modern ? 'c-community-stream' : 'v-container',
      { 'opx-active': opx_active },
    ]"
    :style="modern ? null : 'margin-bottom: 20vh'"
  >
    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Breadcrumb ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
    <c-breadcrumb
      :class="{ 'breadcrumb-max-w mb-12': !modern }"
      :community="community"
      :modern="modern"
      :page-title="$t('community.page.replies_title')"
      :shop="shop"
    ></c-breadcrumb>

    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Masthead (modern) ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
    <section v-if="modern" class="c-modern-hero -soft">
      <div class="c-modern-wrap -narrow">
        <p class="c-modern-eyebrow">
          <span>{{ $t("community.page.community") }}</span>
          <span class="-line"></span>
          <b>{{ community.title }}</b>
        </p>
        <h1 class="c-modern-heading">
          {{ $t("community.page.replies_title") }}
        </h1>
        <p class="c-modern-lead">{{ $t("community.page.replies_subtitle") }}</p>
      </div>
    </section>

    <!-- Modern: centered reading column. Classic: same DOM as v-container/v-row. -->
    <div :class="modern ? 'c-modern-band' : 'v-container c-max-w'">
      <div
        :class="
          modern
            ? 'c-modern-wrap -narrow c-community-stream__list c-modern-embedded'
            : 'v-row align-start justify-center'
        "
      >
        <c-comment-widget
          v-for="comment in comments"
          :key="comment.id"
          :comment="comment"
          :community="community"
          :modern="modern"
          :shop="shop"
        >
        </c-comment-widget>

        <!-- Auto load more -->

        <v-col
          v-if="has_more"
          v-intersect.quiet="
            (isIntersecting) => {
              if (isIntersecting) fetchComments(page + 1);
            }
          "
          cols="12"
          style="height: 50vh"
        >
          <u-loading-ellipsis v-if="busy" css-mode light></u-loading-ellipsis>
        </v-col>
        <p
          v-if="modern && !busy && !comments.length"
          class="c-community-stream__empty"
        >
          {{ $t("community.page.no_replies") }}
        </p>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

import CBreadcrumb from "../../../community/breadcrumb/CBreadcrumb.vue";
import CCommentWidget from "../../../community/comment/widget/CCommentWidget.vue";
import ULoadingEllipsis from "@selldone/components-vue/ui/loading/ellipsis/ULoadingEllipsis.vue";

export default {
  name: "CommunityMyCommentsPage",
  mixins: [],

  components: {
    ULoadingEllipsis,
    CCommentWidget,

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
  },

  data() {
    return {
      opx_active: false,

      //----------------------------------
      busy: false,
      comments: [],
      page: 1,
      itemsPerPage: 10,
      totalItems: 0,
    };
  },

  computed: {
    has_more() {
      return this.totalItems > this.comments.length;
    },
  },
  watch: {},

  created() {
    this.fetchComments(1);
  },
  mounted() {},

  methods: {
    refreshData() {
      this.fetchComments(1);
    },

    //――――――――――――――――――――――― Topics ―――――――――――――――――――――――

    fetchComments(page) {
      if (this.busy) return; // Prevent multiple fetching!

      this.busy = true;
      this.$emit("busy", true);

      this.page = page;

      if (page === 1) {
        // Reset values:
        this.comments = [];
        this.totalItems = 0;
      }

      axios
        .get(window.CAPI.GET_COMMUNITY_MY_COMMENTS(this.community.id), {
          params: {
            offset: (this.page - 1) * this.itemsPerPage,
            limit: this.itemsPerPage,
          },
        })
        .then(({ data }) => {
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
            return;
          }
          this.comments.push(...data.comments);

          if (data.comments.length) {
            this.totalItems = this.comments.length + 1; // Maybe has mode!
          } else {
            this.totalItems = this.comments.length;
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy = false;
          this.$emit("busy", false);
        });
    },
  },
};
</script>

<style lang="scss" scoped>
// ━━━━━━━━━━━━━━━━━━ Modern ━━━━━━━━━━━━━━━━━━
.c-community-stream__list {
  display: flex;
  flex-direction: column;
}

.c-community-stream__empty {
  padding: 40px 16px;
  color: var(--cm-muted);
  text-align: center;
}
</style>
