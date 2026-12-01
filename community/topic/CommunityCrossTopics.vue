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
  <component
    :is="modern ? 'div' : 'v-col'"
    :class="modern ? 'c-cross-strip' : 'c-max-w d-flex align-center'"
    :cols="modern ? undefined : 12"
  >
    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Modern ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
    <template v-if="modern">
      <span class="c-cross-strip__text"
        ><i aria-hidden="true" class="c-ms -s18">alt_route</i
        >{{ $t("community.page.cross_shared") }}</span
      >
      <div class="c-cross-strip__avatars">
        <a
          v-for="item in main_community
            ? [main_community, ...(cross_communities || [])]
            : cross_communities || []"
          :key="item.id"
          :href="getUrl(item)"
          :title="item.title"
          rel="noopener noreferrer"
          target="_blank"
        >
          <v-avatar size="30">
            <img :alt="item.title" :src="getShopImagePath(item.image)" />
          </v-avatar>
        </a>
      </div>
      <v-btn
        class="c-modern-btn -outline c-cross-strip__code"
        variant="flat"
        @click="show_cross = true"
        ><i aria-hidden="true" class="c-ms -s18">content_copy</i
        >{{ $t("community.page.cross_code") }}
      </v-btn>
    </template>

    <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Classic ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
    <template v-else>
      <v-btn
        color="success"
        icon
        size="small"
        variant="flat"
        @click="show_cross = true"
      >
        <v-icon>add</v-icon>
      </v-btn>

      <v-row class="flex-grow-1" justify="end" no-gutters>
        <v-btn
          v-if="main_community"
          key="m"
          :href="getUrl(main_community)"
          :title="main_community.title"
          class="m-2"
          icon
          variant="text"
          size="large"
          target="_blank"
        >
          <v-avatar>
            <img :src="getShopImagePath(main_community.image)" />
          </v-avatar>
        </v-btn>

        <v-btn
          v-for="item in cross_communities"
          :key="item.id"
          :href="getUrl(item)"
          :title="item.title"
          class="m-2"
          icon
          variant="text"
          size="large"
          target="_blank"
        >
          <v-avatar>
            <img :src="getShopImagePath(item.image)" />
          </v-avatar>
        </v-btn>
      </v-row>

      <v-btn v-if="false" icon variant="text">
        <v-icon>more_horiz</v-icon>
      </v-btn>
    </template>

    <!-- ------------------------------------ Cross Dialog ------------------------------------ -->
    <v-dialog
      v-if="show_cross"
      v-model="show_cross"
      :fullscreen="$vuetify.display.smAndDown"
      max-width="640"
      scrollable
    >
      <v-card min-height="420">
        <v-card-title class="d-flex align-center"
          >Create cross topic
          <v-spacer></v-spacer>
          <v-btn icon size="large" @click="show_cross = false" variant="text">
            <v-icon>close</v-icon>
          </v-btn>
        </v-card-title>

        <v-card-text class="text-start d-flex flex-column">
          <p>Copy and past this code in your community's category</p>

          <h2 class="text-center ma-auto text-h2 text-success">
            <span v-copy>{{ community.id }}/{{ topic.id }}</span>
          </h2>
        </v-card-text>
        <v-card-actions></v-card-actions>
      </v-card>
    </v-dialog>
  </component>
</template>

<script lang="ts">
import { CommunityURLs } from "@selldone/sdk-community/url/CommunityURLs";

export default {
  name: "CommunityCrossTopics",
  components: {},
  props: {
    community: {
      required: true,
    },
    topic: {
      required: true,
    },
    /** Modern official design. */
    modern: Boolean,
  },

  data() {
    return {
      show_cross: false,
    };
  },

  computed: {
    cross_communities() {
      return this.topic.cross_communities;
    },
    main_community() {
      return this.topic.main_community;
    },
  },
  methods: {
    getUrl(item) {
      return CommunityURLs.TopicShortUrl(item.id, this.topic.id); // Topic id is same!
    },
  },
};
</script>

<style lang="scss" scoped>
// ━━━━━━━━━━━━━━━━━━ Modern ━━━━━━━━━━━━━━━━━━
.c-cross-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 14px;
  width: 100%;
  max-width: 680px; // Same column as the post cards (.c-container).
  margin: 0 auto 18px;
  padding: 10px 12px 10px 16px;
  border: 1px solid var(--cm-line-2);
  border-radius: 16px;
  background: var(--cm-band);
  text-align: start;
}

.c-cross-strip__text {
  display: inline-flex;
  flex: 1 1 auto;
  align-items: center;
  gap: 8px;
  color: var(--cm-ink-2);
  font-size: 13.5px;
  font-weight: 500;
}

.c-cross-strip__avatars {
  display: flex;

  a + a {
    margin-inline-start: -6px;
  }

  .v-avatar {
    border: 2px solid #fff;
    background: var(--cm-cloud);
  }
}

.c-cross-strip__code.v-btn {
  height: 36px;
  font-size: 13px;
}
</style>
