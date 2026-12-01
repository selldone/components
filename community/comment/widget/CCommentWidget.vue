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
  <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Modern ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
  <div v-if="modern" class="c-modern-tray c-comment-card">
    <article class="c-modern-raised c-comment-card__body">
      <div v-if="comment.post" class="c-comment-card__context">
        <span class="c-comment-card__label"
          ><i aria-hidden="true" class="c-ms -s16">article</i
          >{{ $t("community.page.on_post") }}</span
        >
        <div
          class="c-comment-card__quote c-body html-style"
          v-html="smartText(comment.post.body)"
        ></div>
      </div>

      <div class="c-comment-card__mine">
        <v-avatar class="avatar-gradient -thin" size="36">
          <v-img :src="getUserAvatar(comment.user_id)" />
        </v-avatar>
        <div class="c-comment-card__bubble">
          <b
            >{{ $t("community.page.your_comment") }}
            <small>{{ getFromNowString(comment.created_at) }}</small></b
          >
          <p dir="auto">{{ comment.body }}</p>
        </div>
      </div>

      <div class="c-comment-card__votes">
        <span :title="$t('community.commons.agree')"
          ><i aria-hidden="true" class="c-ms -s16">thumb_up</i
          >{{ numeralFormat(comment.agrees || 0, "0.[0]a") }}</span
        >
        <span :title="$t('community.commons.disagree')"
          ><i aria-hidden="true" class="c-ms -s16">thumb_down</i
          >{{ numeralFormat(comment.disagrees || 0, "0.[0]a") }}</span
        >
      </div>

      <div class="c-comment-card__replies">
        <c-comments-list
          :parent="comment"
          :post="comment.post"
          :shop="shop"
          show
        >
        </c-comments-list>
      </div>
    </article>
  </div>

  <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Classic ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
  <v-col v-else class="c-container" cols="12">
    <div class="c-widget bg-white">
      <!-- Post Message -->
      <small class="mx-2 mt-4 d-block">Context:</small>
      <div
        class="mx-4 c-body html-style"
        v-html="smartText(comment.post.body)"
      ></div>

      <!-- My Comment -->

      <small class="mx-2 mt-4 d-block"
        >Your comment: {{ getFromNowString(comment.created_at) }}</small
      >

      <p class="mx-4 c-body font-weight-bold">{{ comment.body }}</p>

      <div class="d-flex mx-4">
        <v-spacer></v-spacer>
        <div class="m-1 p-2">
          <v-icon class="me-1" size="small">thumb_down</v-icon>
          {{ numeralFormat(comment.disagrees, "0.[0]a") }}
        </div>
        <div class="m-1 p-2">
          <v-icon class="me-1" size="small">thumb_up</v-icon>
          {{ numeralFormat(comment.agrees, "0.[0]a") }}
        </div>
      </div>

      <c-comments-list
        :parent="comment"
        :post="comment.post"
        :shop="shop"
        class="mx-4"
        show
      >
      </c-comments-list>
    </div>
  </v-col>
</template>

<script lang="ts">
import CCommentsList from "../list/CCommentsList.vue";
import { SmartConvertTextToHtmlHashtags } from "@selldone/core-js/helper/html/HtmlHelper.ts";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";

export default {
  name: "CCommentWidget",
  mixins: [DateMixin],

  components: { CCommentsList },
  props: {
    community: {
      required: true,
      type: Object,
    },

    shop: {},

    comment: {
      required: true,
      type: Object,
    },

    /** Modern official design. */
    modern: Boolean,
  },

  data() {
    return {};
  },

  computed: {},

  mounted() {},

  methods: {
    smartText(text) {
      return SmartConvertTextToHtmlHashtags(
        text,
        false,
        false,
        "/community" /*Search in community!*/,
      );
    },
  },
};
</script>

<style lang="scss" scoped>
// ━━━━━━━━━━━━━━━━━━ Modern ━━━━━━━━━━━━━━━━━━
.c-comment-card__body {
  padding: 20px 22px 8px;
  text-align: start;
}

.c-comment-card__context {
  margin-bottom: 16px;
  padding: 12px 14px;
  border-radius: 14px;
  background: var(--cm-band);
}

.c-comment-card__label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
  color: var(--cm-muted);
  font-size: 12px;
  font-weight: 600;
}

// Long posts: show the opening lines only.
.c-comment-card__quote {
  max-height: 7.5em;
  overflow: hidden;
  color: var(--cm-ink-2);
  font-size: 14px;
  line-height: 1.5;
  -webkit-mask-image: linear-gradient(180deg, #000 70%, transparent);
  mask-image: linear-gradient(180deg, #000 70%, transparent);
}

.c-comment-card__mine {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.c-comment-card__bubble {
  min-width: 0;
  padding: 9px 14px;
  border-radius: 4px 16px 16px 16px;
  background: var(--cm-indigo-soft);

  b {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 6px;
    color: var(--cm-ink);
    font-size: 13px;
  }

  small {
    color: var(--cm-muted);
    font-weight: 500;
  }

  p {
    margin: 2px 0 0;
    color: var(--cm-ink);
    font-size: 15px;
    line-height: 1.6;
    overflow-wrap: anywhere;
    white-space: pre-line;
  }

  .v-locale--is-rtl & {
    border-radius: 16px 4px 16px 16px;
  }
}

.c-comment-card__votes {
  display: flex;
  gap: 16px;
  margin-block: 8px 4px;
  margin-inline-start: 46px;
  color: var(--cm-muted);
  font-size: 12.5px;

  span {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }
}

.c-comment-card__replies {
  margin-inline-start: 46px;
}

// Phones: the reply list needs the full card width for its actions.
@media (max-width: 600px) {
  .c-comment-card.c-modern-tray {
    padding: 6px;
  }

  .c-comment-card__body {
    padding: 14px 10px 6px;
  }

  .c-comment-card__votes,
  .c-comment-card__replies {
    margin-inline-start: 0;
  }
}
</style>
