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
    :id="'post-' + post.id"
    v-intersect.quiet.once="
      (isIntersecting) => {
        if (isIntersecting) onCommunityPostImpression(topic, post);
      }
    "
    class="c-container pa-3 -force-rounded"
  >
    <!-- tips: overflow-visible: show discount ribbon of product -->

    <div class="c-widget bg-white overflow-visible">
      <!-- Header -->
      <div class="d-flex mx-4 mt-2 align-center">
        <v-avatar
          :class="avatar_class"
          class="c-avatar pp"
          color="#fafafa"
          size="3.2em"
          @click="showCommunityUserProfile(post.profile)"
        >
          <img :src="getUserAvatar(post.user_id)" alt="User" />
        </v-avatar>
        <div class="flex-grow-1 ps-3 pe-2 overflow-hidden">
          <b
            :class="{ 'c-post-name': modern }"
            class="d-block single-line text-capitalize"
            >{{ post.profile.name }}
            <i
              v-if="modern && post.profile.verified"
              :title="$t('community.page.verified')"
              aria-hidden="true"
              class="c-ms -fill -s18 c-post-name__verified"
              >verified</i
            >
            <v-icon
              v-else-if="post.profile.verified"
              class="ms-1"
              color="blue"
              size="small"
              >verified
            </v-icon>
            <span
              v-if="modern && role_label"
              :class="avatar_class"
              class="c-post-role"
              >{{ role_label }}</span
            >
          </b>
          <small class="d-block single-line">{{
            post.profile.description
          }}</small>
          <small class="d-block">{{ getFromNowString(post.created_at) }}</small>
        </div>

        <div class="opx">
          <v-btn
            v-if="!simpleMode"
            icon
            variant="text"
            @click="
              (e) =>
                showCommunityPostActionsMenu(
                  e.target,
                  topic,
                  post,
                  (post, topic_removed) =>
                    $emit('delete', { post, topic_removed }),
                )
            "
          >
            <v-icon>more_horiz</v-icon>
          </v-btn>
        </div>
      </div>

      <!-- Topic header (the modern topic masthead already shows the title) -->
      <div v-if="question && !modern" class="mx-4 mt-1">
        <small>{{ $t("community.commons.topic_title") }}</small>
        <h1>
          {{ topic.title }}
        </h1>
      </div>
      <!-- Topic header in feed -->
      <div v-else-if="showTopicTitle" class="mx-4 mt-1">
        <small>{{ $t("community.commons.topic_title") }}</small>
        <h2>
          {{ topic.title }}
        </h2>
      </div>

      <!-- Cross community -->
      <div v-if="post.cross" class="mt-1 mx-4 text-subtitle-2 text-end">
        {{ post.cross.title }}
        <v-avatar class="ms-1 hover-scale force-top" size="24"
          ><img :src="getShopImagePath(post.cross.image)" alt="Source"
        /></v-avatar>
        <v-icon class="ms-2 rotate-90-s">alt_route</v-icon>
      </div>

      <!-- Deleted -->
      <p v-if="post.deleted_at" class="mx-4 mt-1 text-subtitle-2 text-red">
        {{ $t("global.commons.deleted_at") }}
        {{ getLocalTimeString(post.deleted_at) }}
      </p>

      <!-- Message -->
      <v-btn
        v-if="post.offensive"
        class="m-4"
        color="red"
        size="small"
        variant="text"
        @click="force_show = !force_show"
      >
        <v-icon class="me-1" size="small">warning</v-icon>
        {{ $t("community.widget.offensive_message") }}
      </v-btn>

      <div
        v-if="!post.offensive || force_show"
        class="m-4 c-body html-style"
        v-html="smartText(post.body)"
      ></div>

      <!-- Attachment files -->
      <c-attach-viewer
        v-if="post?.attachments?.length"
        :files="post?.attachments"
        :post="post"
      >
      </c-attach-viewer>

      <!-- Poll -->
      <c-post-poll
        v-if="question && topic.poll"
        :busy="busy_poll"
        :user-selected-id="topic.action && topic.action.poll"
        :value="topic.poll"
        class="mb-2"
        @click:item="setPollAnswer"
      ></c-post-poll>

      <!-- Image -->
      <c-image-view
        v-if="post.image"
        :aspect-ratio="post.aspect"
        :src="getShopImagePath(post.image)"
        fullscreen
        height="auto"
        width="100%"
      ></c-image-view>

      <!-- Video -->
      <video
        v-if="post.video"
        controls
        muted="muted"
        preload="metadata"
        style="max-height: 400px; background-color: #000"
        width="100%"
        @play="onPlayMedia"
      >
        <source
          :src="getVideoUrl(post.video)"
          :type="VideoHelper.GetMime(post.video)"
        />
      </video>

      <!-- Voice -->
      <div v-if="post.voice" class="p-2">
        <audio
          :src="getVoiceUrl(post.voice)"
          class="w-100 rounded"
          controls
          style="background-color: #000"
          @play="onPlayMedia"
        ></audio>
      </div>

      <!-- Link -->

      <div v-if="post.link_preview" class="mx-4 my-2">
        <h3>{{ post.link_preview.title }}</h3>
        <p v-if="post.link_preview.type !== 'link'">
          {{ post.link_preview.description }}
        </p>

        <div class="mt-2" v-html="post.link_preview.html"></div>
      </div>

      <!-- Product -->
      <c-product-view
        v-if="post.product_id"
        :community="community"
        :product-id="post.product_id"
        :shop="shop"
      ></c-product-view>

      <!-- Reactions & Insights -->

      <div v-if="!simpleMode && modern" class="c-post-summary">
        <button
          v-if="reactions.length"
          class="c-post-summary__reactions"
          type="button"
          @click="showCommunityPostReactions(post, reactions[0].act.code)"
        >
          <span class="c-post-summary__faces">
            <img
              v-for="item in reactions.slice(0, 3)"
              :key="item.act.code"
              :alt="$t(item.act.name)"
              :src="item.act.image"
              height="20"
              width="20"
            />
          </span>
          <span :title="$t('community.commons.reactions')">{{
            numeralFormat(reactions_sum, "0.[0]a")
          }}</span>
        </button>
        <span v-if="post.views" class="c-post-summary__item"
          ><i aria-hidden="true" class="c-ms -s16">play_arrow</i
          >{{ numeralFormat(post.views, "0.[0]a") }}</span
        >
        <button
          v-if="post.reports"
          class="c-post-summary__item -alert"
          type="button"
          @click="showCommunityPostReportsMenu(post)"
        >
          <i aria-hidden="true" class="c-ms -s16">flag</i
          >{{ numeralFormat(post.reports, "0.[0]a") }}
        </button>
        <span class="c-post-summary__space"></span>
        <button
          v-if="post.total_comments"
          class="c-post-summary__item"
          type="button"
          :title="$t('community.commons.comments')"
          @click="show_comments = !show_comments"
        >
          <i aria-hidden="true" class="c-ms -s16">chat_bubble</i
          >{{ numeralFormat(post.total_comments, "0.[0]a") }}
        </button>
        <button
          v-if="access.admin && !showInsights"
          class="c-post-summary__item -link"
          type="button"
          @click="showCommunityPostInsights(post)"
        >
          <i aria-hidden="true" class="c-ms -s16">insights</i
          >{{ $t("community.commons.view_insight") }}
        </button>
      </div>

      <div v-else-if="!simpleMode" class="mx-4 py-2 d-flex">
        <div class="single-line text-subtitle-2">
          <!-- Show reports to admin -->
          <span
            v-if="post.reports"
            class="text-red pp"
            @click="showCommunityPostReportsMenu(post)"
          >
            <v-icon color="red" size="20">report</v-icon>
            {{ post.reports }} report(s)
          </span>

          <span
            v-if="post.reports && (post.views || reactions.length)"
            class="mx-1 op-0-2"
            >/</span
          >

          <!-- Show media views -->
          <span v-if="post.views">
            <v-icon size="20">play_arrow</v-icon>
            {{ post.views }} play
          </span>

          <span v-if="post.views && reactions.length" class="mx-1 op-0-2"
            >/</span
          >

          <!-- Users reactions -->

          <template v-for="(item, i) in reactions" :key="'i-' + i">
            <span
              class="pp hover-blue"
              @click="showCommunityPostReactions(post, item.act.code)"
              ><img
                :src="item.act.image"
                height="16"
                width="16"
                :alt="item.act.code"
              />
              {{ numeralFormat(item.value, "0.[0]a") }}
              <span v-if="i < 3" class="text-lowercase">{{
                $t(item.act.name)
              }}</span></span
            >
            <span
              v-if="i < reactions.length - 1"
              :key="'s-' + i"
              class="mx-1 op-0-2"
              >/</span
            >
          </template>
        </div>

        <v-spacer></v-spacer>
        <v-btn
          v-if="access.admin && !showInsights"
          color="blue"
          variant="text"
          @click="showCommunityPostInsights(post)"
        >
          {{ $t("community.commons.view_insight") }}
        </v-btn>
      </div>

      <!-- Modern: inline admin insights (Insights switch) -->
      <div
        v-if="!simpleMode && showInsights && access.admin"
        class="c-post-insights"
      >
        <div class="c-post-insights__head">
          <span class="c-modern-flag"
            ><i aria-hidden="true" class="c-ms -s14">insights</i
            >{{ $t("community.page.post_insights") }}</span
          >
          <span>{{ $t("community.page.since_published") }}</span>
        </div>
        <dl class="c-post-insights__grid">
          <div v-for="item in insight_items" :key="item.code">
            <dt>{{ $t(item.name) }}</dt>
            <dd :class="{ '-alert': item.code === 'reports' && post.reports }">
              {{ numeralFormat(post[item.code] || 0, "0.[0]a") }}
            </dd>
          </div>
        </dl>
        <template v-if="reactions.length">
          <div aria-hidden="true" class="c-post-insights__stack">
            <i
              v-for="item in reactions"
              :key="item.act.code"
              :style="{
                width: (item.value / reactions_total) * 100 + '%',
                background: reaction_colors[item.act.code],
              }"
            ></i>
          </div>
          <div class="c-post-insights__legend">
            <span v-for="item in reactions" :key="item.act.code"
              ><i :style="{ background: reaction_colors[item.act.code] }"></i
              >{{ $t(item.act.name) }}
              <b>{{ numeralFormat(item.value, "0.[0]a") }}</b></span
            >
          </div>
        </template>
      </div>

      <hr v-if="!simpleMode && !modern" class="opx" />

      <!-- User actions -->

      <div v-if="!simpleMode" :class="{ 'c-post-actions': modern }">
        <v-menu
          close-delay="300ms"
          close-on-content-click
          content-class="rounded-0 bg-white px-3 border "
          location="top"
          open-delay="100ms"
          open-on-click
          open-on-hover
        >
          <template v-slot:activator="{ props }">
            <v-btn :loading="busy_reaction" tile v-bind="props" variant="text">
              <template v-if="reaction">
                <img
                  :src="reaction.image"
                  class="me-1 bounceIn"
                  height="24"
                  width="24"
                  alt="reaction"
                />
                {{ $t(reaction.name) }}
              </template>
              <template v-else>
                <i v-if="modern" aria-hidden="true" class="c-ms">thumb_up</i>
                <v-icon v-else class="me-1">thumb_up_off_alt</v-icon>
                {{ $t("community.commons.like") }}
              </template>
            </v-btn>
          </template>

          <span
            v-for="(rec, key, i) in PostReaction"
            :key="key"
            :caption="$t(rec.name)"
            class="sub-caption -hover"
          >
            <v-btn
              :style="{ 'animation-delay': 50 * i + 'ms' }"
              class="m-2 zoomIn anim-fast"
              icon
              variant="text"
              @click="setReaction(rec.code)"
              ><img :src="rec.image" height="24" width="24" :alt="$t(rec.name)"
            /></v-btn>
          </span>
        </v-menu>

        <v-btn tile variant="text" @click="show_comments = !show_comments">
          <i
            v-if="modern"
            :class="{ '-fill': show_comments }"
            aria-hidden="true"
            class="c-ms"
            >chat_bubble</i
          >
          <v-icon v-else class="me-1"
            >{{ show_comments ? "chat_bubble" : "chat_bubble_outline" }}
          </v-icon>
          {{ $t("community.commons.comment") }}

          <span v-if="post.total_comments" class="ms-1"
            >({{ numeralFormat(post.total_comments, "0.[0]a") }})</span
          >
        </v-btn>

        <v-btn tile variant="text" @click="share">
          <i v-if="modern" aria-hidden="true" class="c-ms">share</i>
          <v-icon v-else class="me-1">share</v-icon>
          {{ $t("community.commons.share") }}
        </v-btn>
      </div>
      <c-comments-list
        v-if="!simpleMode"
        v-model:show="show_comments"
        :post="post"
        :shop="shop"
      >
      </c-comments-list>
    </div>

    <!-- Trend -->
    <u-ribbon v-if="!simpleMode && is_trend" left680="3px" red top680="13px">
      <v-icon size="small">local_fire_department</v-icon>
      {{ $t("community.commons.trend") }}
    </u-ribbon>
    <!-- Approved -->
    <u-ribbon v-else-if="post.approved" green left680="3px" top680="13px">
      {{ $t("community.commons.approved") }}
    </u-ribbon>
  </div>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

import { SmartConvertTextToHtmlHashtags } from "@selldone/core-js/helper/html/HtmlHelper.ts";
import CCommentsList from "../../../community/comment/list/CCommentsList.vue";
import CImageView from "../../../community/image/view/CImageView.vue";
import URibbon from "../../../ui/ribbon/URibbon.vue";
import CPostPoll from "../../../community/post/poll/CPostPoll.vue";
import CProductView from "../../../community/product/view/CProductView.vue";
import CAttachViewer from "../../../community/attach/viewer/CAttachViewer.vue";
import { VideoHelper } from "@selldone/core-js/helper/video/VideoHelper.ts";
import { CommunityPost, CommunityPostReaction } from "@selldone/core-js";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import AuthMixin from "@selldone/components-vue/mixin/auth/AuthMixin.ts";
import CommunityMixin from "@selldone/components-vue/mixin/community/CommunityMixin.ts";

export default {
  name: "CPostWidget",
  mixins: [DateMixin, AuthMixin, CommunityMixin],
  components: {
    CAttachViewer,
    CProductView,
    CPostPoll,
    URibbon,
    CImageView,
    CCommentsList,
  },
  props: {
    community: {
      required: true,
      type: Object,
    },

    shop: {},

    topicTitle: {},

    topic: {
      require: true,
      type: Object,
    },
    post: {
      require: true,
      type: Object,
    },

    question: {
      // is main topic post!
      default: false,
      type: Boolean,
    },
    showTopicTitle: {
      // is main topic post!
      default: false,
      type: Boolean,
    },

    simpleMode: {
      type: Boolean,
      default: false,
    },

    /** Modern official design: the topic masthead shows the title. */
    modern: Boolean,
    /** Modern: show admin post insights inline (Insights switch). */
    showInsights: Boolean,
  },

  data() {
    return {
      VideoHelper: VideoHelper,

      show_comments: false,

      PostReaction: CommunityPostReaction.Reactions,

      busy_reaction: false,

      busy_poll: false,

      force_show: false,

      insight_items: [
        CommunityPost.PostActions.impressions,
        { code: "views", name: "community.page.media_views" },
        CommunityPost.PostActions.saves,
        CommunityPost.PostActions.shares,
        CommunityPost.PostActions.embeds,
        CommunityPost.PostActions.reports,
      ],
      reaction_colors: {
        LIKE: "#4f46e5",
        CLAP: "#7c74ee",
        IDEA: "#1baf7a",
        SMILE: "#eda100",
        DISAGREE: "#e34948",
      },
    };
  },

  computed: {
    access() {
      return this.community.access;
    },

    avatar_class() {
      if (
        this.community.admins_list &&
        this.community.admins_list.includes(this.post.user_id)
      ) {
        return "-owner";
      } else if (
        this.community.moderators_list &&
        this.community.moderators_list.includes(this.post.user_id)
      ) {
        return "-moderator";
      } else if (this.topic.user_id === this.post.user_id) {
        return "-starter";
      }
      return null;
      /*
      return ["-owner", "-moderator", "-starter"][
        Math.round(Math.random() * 2.5)
      ];*/
    },

    reactions() {
      const out = [
        { act: CommunityPostReaction.Reactions.LIKE, value: this.post.likes },
        { act: CommunityPostReaction.Reactions.SMILE, value: this.post.smiles },
        { act: CommunityPostReaction.Reactions.CLAP, value: this.post.claps },
        { act: CommunityPostReaction.Reactions.IDEA, value: this.post.ideas },
        {
          act: CommunityPostReaction.Reactions.DISAGREE,
          value: this.post.disagrees,
        },
      ];

      return out
        .filter((i) => i.value)
        .sort(function (a, b) {
          return b.value - a.value;
        });
    },

    reaction() {
      return (
        this.post.action &&
        this.post.action.reaction &&
        CommunityPostReaction.Reactions[this.post.action.reaction]
      );
    },
    is_trend() {
      return this.question && this.topic && this.topic.trend;
    },
    role_label() {
      return {
        "-owner": this.$t("community.page.role_admin"),
        "-moderator": this.$t("community.page.role_moderator"),
        "-starter": this.$t("community.page.role_starter"),
      }[this.avatar_class];
    },
    reactions_sum() {
      return this.reactions.reduce((sum, item) => sum + item.value, 0);
    },
    reactions_total() {
      return this.reactions.reduce((sum, item) => sum + item.value, 0) || 1;
    },
  },

  mounted() {},

  methods: {
    getVideoUrl(file_name: string) {
      return window.CDN.GET_VIDEO_URL(file_name);
    },
    getVoiceUrl(file_name: string) {
      return window.CDN.GET_VIDEO_URL(file_name);
    },

    smartText(text) {
      return SmartConvertTextToHtmlHashtags(
        text,
        false,
        true,
        "/community" /*Search in community!*/,
      );
    },
    share(e) {
      this.showCommunitySharePost(e.target, this.shop, this.topic, this.post);
    },
    //――――――――――――――――――――――――― Set post reaction ―――――――――――――――――――――――――

    setReaction(reaction) {
      if (!this.USER()) {
        this.NeedLogin();
        return;
      }
      this.busy_reaction = true;

      axios
        .post(
          window.CAPI.POST_COMMUNITY_TOPIC_POST_REACTION(
            this.post.community_id,
            this.topic.id,
            this.post.id,
          ),
          {
            reaction: reaction,
          },
        )
        .then(({ data }) => {
          if (!data.error) {
            this.post.action = data.action;
            Object.assign(this.post, data.post); // Update reactions count on post!
            this.$emit("update:action", data.action);
          } else {
            NotificationService.showErrorAlert(null, data.error_msg);
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_reaction = false;
        });
    },

    onPlayMedia() {
      this.onCommunityPostView(this.topic, this.post); // + Set on community analytic
    },
    //――――――――――――――――――――――――― Set poll answer ―――――――――――――――――――――――――

    setPollAnswer(item) {
      if (!this.USER()) {
        this.NeedLogin();
        return;
      }

      this.busy_poll = item;

      axios
        .post(
          window.CAPI.POST_COMMUNITY_TOPIC_POLL(
            this.community.id,
            this.topic.id,
          ),
          {
            poll: item.id,
          },
        )
        .then(({ data }) => {
          if (!data.error) {
            this.topic.action = data.action;
            this.topic.poll = data.poll;
            this.$emit("update:poll", data.poll);
          } else {
            NotificationService.showErrorAlert(null, data.error_msg);
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_poll = false;
        });
    },
  },
};
</script>

<style lang="scss" scoped>
// ━━━━━━━━━━━━━━━━━━ Modern post card ━━━━━━━━━━━━━━━━━━
.c-post-name {
  display: flex !important;
  align-items: center;
  gap: 6px;
}

.c-post-name__verified {
  color: #1d9bf0;
}

.c-post-role {
  padding: 1px 8px;
  border-radius: 999px;
  background: #f3f2fc;
  color: #4c4661;
  font-size: 11px;
  font-weight: 700;
  text-transform: none;

  &.-owner {
    background: #eef0ff;
    color: #4f46e5;
  }

  &.-moderator {
    background: #e6f4fb;
    color: #0b6a94;
  }

  &.-starter {
    background: #e6f6ee;
    color: #0f8a4f;
  }
}

.c-post-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 12px;
  margin: 0 16px;
  padding-block: 12px;
  color: #4c4661;
  font-size: 13px;
  text-align: start;
}

.c-post-summary__reactions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: inherit;

  &:hover {
    color: #12102a;
  }
}

.c-post-summary__faces {
  display: inline-flex;

  img {
    width: 22px;
    height: 22px;
    padding: 1px;
    border: 2px solid #fff;
    border-radius: 50%;
    background: #fff;

    & + img {
      margin-inline-start: -7px;
    }
  }
}

.c-post-summary__item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: inherit;

  &.-alert {
    color: #c53030;
  }

  &.-link {
    color: #4f46e5;
    font-weight: 600;
  }
}

.c-post-summary__space {
  flex: 1 1 auto;
}

// Equal-width Like / Comment / Share, as in the mockup.
.c-post-actions {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-top: 1px solid #efedf6;

  :deep(.v-btn) {
    width: 100%;
    height: 48px;
    color: #4c4661;
    font-size: 14px;
    font-weight: 600;
    letter-spacing: 0;
    text-transform: none;

    .c-ms {
      margin-inline-end: 8px;
    }
  }
}

// ━━━━━━━━━━━━━━━━━━ Modern inline insights ━━━━━━━━━━━━━━━━━━
.c-post-insights {
  margin: 0 16px 12px;
  padding: 12px 14px 14px;
  border: 1px dashed #e3e0ef;
  border-radius: 14px;
  background: #fbfbfe;
  text-align: start;
}

.c-post-insights__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
  color: #8e88a3;
  font-size: 11.5px;
}

.c-post-insights__grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 8px 14px;
  margin: 0;

  dt {
    overflow: hidden;
    color: #8e88a3;
    font-size: 11.5px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  dd {
    margin: 0;
    color: #12102a;
    font-size: 15.5px;
    font-variant-numeric: tabular-nums;
    font-weight: 700;

    &.-alert {
      color: #c53030;
    }
  }

  @media (max-width: 600px) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

.c-post-insights__stack {
  display: flex;
  gap: 2px;
  height: 8px;
  margin: 12px 0 8px;
  overflow: hidden;
  border-radius: 999px;

  i {
    display: block;
    height: 100%;
  }
}

.c-post-insights__legend {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
  color: #4c4661;
  font-size: 12px;

  span {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }

  i {
    width: 9px;
    height: 9px;
    border-radius: 3px;
  }

  b {
    color: #12102a;
    font-weight: 600;
  }
}
</style>
