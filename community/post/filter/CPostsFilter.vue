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
  <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Modern ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
  <div v-if="modern" class="c-posts-filter">
    <div
      :aria-label="$t('community.page.posts_filter')"
      class="c-posts-filter__seg"
      role="group"
    >
      <button
        :aria-pressed="filter === 'posts' ? 'true' : 'false'"
        type="button"
        @click="$emit('update:filter', 'posts')"
      >
        <i aria-hidden="true" class="c-ms -s18">forum</i>
        {{ $t("community.filter.all_posts") }}
      </button>
      <button
        :aria-pressed="filter === 'media' ? 'true' : 'false'"
        type="button"
        @click="$emit('update:filter', 'media')"
      >
        <i aria-hidden="true" class="c-ms -s18">perm_media</i>
        {{ $t("community.filter.media_only") }}
      </button>
    </div>

    <label class="c-posts-filter__search">
      <i aria-hidden="true" class="c-ms -s18">search</i>
      <input
        :placeholder="$t('community.page.search_topic')"
        :value="search"
        type="search"
        @input="(e) => $emit('update:search', e.target.value)"
      />
    </label>

    <v-menu location="bottom end">
      <template v-slot:activator="{ props }">
        <button
          :aria-busy="loadingSort ? 'true' : 'false'"
          class="c-posts-filter__sort"
          type="button"
          v-bind="props"
        >
          {{ sort.text }}
          <v-progress-circular
            v-if="loadingSort"
            indeterminate
            size="14"
            width="2"
          ></v-progress-circular>
          <i v-else aria-hidden="true" class="c-ms -s18">expand_more</i>
        </button>
      </template>
      <v-list class="text-start" density="compact">
        <v-list-item
          v-for="(item, index) in sorts"
          :key="index"
          :active="sort === item"
          @click="
            sort = item;
            $emit('update:sort', item);
          "
        >
          <v-list-item-title>{{ item.text }}</v-list-item-title>
        </v-list-item>
      </v-list>
    </v-menu>

    <button
      :aria-label="$t('community.page.focus_mode')"
      :aria-pressed="opxActive ? 'true' : 'false'"
      class="c-posts-filter__focus"
      type="button"
      @click="$emit('update:opxActive', !opxActive)"
    >
      <i aria-hidden="true" class="c-ms">{{
        opxActive ? "view_headline" : "wysiwyg"
      }}</i>
      <v-tooltip activator="parent" location="top">
        {{ $t("community.page.focus_mode") }}
      </v-tooltip>
    </button>
  </div>

  <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Classic ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
  <v-col v-else class="c-max-w" cols="12">
    <div class="bg-white c-widget nopx">
      <div class="d-flex border-between">
        <v-btn
          :color="opxActive ? 'success' : undefined"
          class="border-end"
          min-height="56"
          size="large"
          variant="text"
          tile
          min-width="56"
          @click="$emit('update:opxActive', !opxActive)"
        >
          <v-icon class="me-1"
            >{{ !opxActive ? "wysiwyg" : "view_headline" }}
          </v-icon>
        </v-btn>

        <v-btn
          :color="filter === 'posts' ? 'success' : undefined"
          size="large"
          min-height="56"
          min-width="56"
          tile
          variant="text"
          @click="$emit('update:filter', 'posts')"
        >
          <v-icon class="me-1">batch_prediction</v-icon>
          <span class="d-none d-sm-inline-block tnt">
            {{ $t("community.filter.all_posts") }}</span
          >
        </v-btn>

        <v-btn
          :color="filter === 'media' ? 'success' : undefined"
          min-height="56"
          min-width="56"
          tile
          size="large"
          variant="text"
          @click="$emit('update:filter', 'media')"
        >
          <v-icon class="me-1">photo_camera</v-icon>
          <span class="d-none d-sm-inline-block tnt">
            {{ $t("community.filter.media_only") }}
          </span>
        </v-btn>

        <v-text-field
          :model-value="search"
          :placeholder="$t('global.commons.search')"
          append-inner-icon="search"
          class="w-50"
          clearable
          flat
          hide-details
          single-line
          variant="solo"
          @update:model-value="(val) => $emit('update:search', val)"
        >
        </v-text-field>
      </div>
    </div>

    <v-menu>
      <template v-slot:activator="{ props }">
        <v-btn
          :loading="loadingSort"
          class="mt-2"
          color="blue"
          v-bind="props"
          variant="text"
        >
          {{ sort.text }}
          <v-icon class="ms-1" size="small"
            >{{ sort.sortDesc ? "south" : "north" }}
          </v-icon>
        </v-btn>
      </template>
      <v-list class="text-start">
        <v-list-item
          v-for="(item, index) in sorts"
          :key="index"
          :disabled="sort === item"
          @click="
            sort = item;
            $emit('update:sort', item);
          "
        >
          <v-list-item-title>{{ item.text }}</v-list-item-title>
        </v-list-item>
      </v-list>
    </v-menu>
  </v-col>
</template>

<script lang="ts">
export default {
  name: "CPostsFilter",

  props: {
    filter: {
      default: "posts",
    },
    search: {},
    opxActive: {},
    loadingSort: {
      type: Boolean,
      default: false,
    },
    /** Modern official design. */
    modern: Boolean,
  },

  data() {
    return {
      sorts: [
        {
          sortBy: "created_at",
          sortDesc: true,
          text: this.$t("community.filter.created_at"),
        },
        {
          sortBy: "created_at",
          sortDesc: false,
          text: this.$t("community.filter.created_at_asc"),
        },
        {
          sortBy: "positive-reactions",
          sortDesc: true,
          text: this.$t("community.filter.positive_reactions"),
        },
        {
          sortBy: "engagement",
          sortDesc: true,
          text: this.$t("community.filter.engaged"),
        },
      ],

      sort: null,
    };
  },

  created() {
    this.sort = this.sorts[0];
  },
};
</script>

<style lang="scss" scoped>
// ━━━━━━━━━━━━━━━━━━ Modern ━━━━━━━━━━━━━━━━━━
.c-posts-filter {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  width: 100%;
  max-width: 680px; // Same column as the post cards.
  margin: 28px auto 14px;
  text-align: start;
}

.c-posts-filter__seg {
  display: inline-flex;
  gap: 2px;
  padding: 3px;
  border-radius: 999px;
  background: var(--cm-cloud);

  button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 32px;
    padding-inline: 12px;
    border-radius: 999px;
    color: var(--cm-ink-2);
    font-size: 13px;
    font-weight: 500;

    &[aria-pressed="true"] {
      background: #fff;
      box-shadow: 0 1px 3px rgba(18, 16, 42, 0.14);
      color: var(--cm-ink);
    }
  }
}

.c-posts-filter__search {
  display: flex;
  flex: 1 1 160px;
  align-items: center;
  gap: 8px;
  min-width: 0;
  height: 36px;
  padding-inline: 12px;
  border: 1px solid var(--cm-line);
  border-radius: 10px;
  background: #fff;
  color: var(--cm-muted);

  input {
    flex: 1 1 auto;
    min-width: 0;
    border: 0;
    outline: none;
    background: transparent;
    color: var(--cm-ink);
    font-size: 13.5px;
  }

  &:focus-within {
    border-color: var(--cm-indigo-line);
    box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.12);
  }
}

.c-posts-filter__sort,
.c-posts-filter__focus {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 36px;
  border: 1px solid var(--cm-line);
  border-radius: 10px;
  background: #fff;
  color: var(--cm-ink);
  font-size: 13.5px;
  font-weight: 500;

  .c-ms {
    color: var(--cm-muted);
  }
}

.c-posts-filter__sort {
  padding-inline: 14px 10px;
}

.c-posts-filter__focus {
  width: 36px;

  &[aria-pressed="true"] {
    border-color: var(--cm-indigo-line);
    background: var(--cm-indigo-soft);

    .c-ms {
      color: var(--cm-indigo);
    }
  }
}
</style>
