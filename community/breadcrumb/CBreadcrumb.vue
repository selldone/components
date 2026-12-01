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
  <v-col :class="{ 'c-breadcrumb-host': modern }" cols="12">
    <!-- Modern: sticky full-width community bar. Classic: floating rounded widget. -->
    <div
      :class="
        modern
          ? 'c-modern-bar'
          : {
              'c-widget d-sm-flex align-center nopx overflow-x-auto -header py-2 thin-scroll position-relative': true,
              'text-center': $vuetify.display.xs,
              'rounded-28px': !$vuetify.display.xs,
            }
      "
    >
      <div
        :class="{ 'c-modern-wrap c-modern-bar__row': modern }"
        :style="modern ? null : 'display: contents'"
      >
        <nav
          :aria-label="$t('community.page.breadcrumb')"
          :class="
            modern
              ? 'c-modern-bar__crumbs'
              : 'flex-grow-1 px-4 py-2 d-block d-sm-flex align-center c-breadcrumb'
          "
        >
          <!-- ▄▄▄▄▄▄▄▄▄▄▄▄▄ Login button ▄▄▄▄▄▄▄▄▄▄▄▄▄ -->

          <v-btn
            v-if="!USER()"
            :aria-label="$t('global.actions.login_now')"
            :class="{
              'absolute-top-end': !modern && $vuetify.display.xs,
              'me-2 ms-sm-n2': !modern,
              'me-1': modern,
            }"
            :size="modern || !$vuetify.display.xs ? 'small' : undefined"
            icon
            variant="text"
            @click="NeedLogin()"
          >
            <v-icon>person</v-icon>
            <v-tooltip v-if="modern" activator="parent" location="bottom">
              {{ $t("global.actions.login_now") }}
            </v-tooltip>
          </v-btn>

          <!-- ▄▄▄▄▄▄▄▄▄▄▄▄▄ User menu ▄▄▄▄▄▄▄▄▄▄▄▄▄ -->

          <v-menu
            v-if="USER()"
            close-delay="300ms"
            min-width="220"
            open-on-click
            open-on-hover
          >
            <template v-slot:activator="{ props }">
              <v-avatar
                :class="{
                  'float-start': !modern && $vuetify.display.xs,
                  'me-2 ms-sm-n2': !modern,
                  'me-2': modern,
                }"
                :size="modern ? 30 : $vuetify.display.xs ? 48 : 36"
                class="avatar-gradient -thin -user pp"
                v-bind="props"
              >
                <v-img :src="getUserAvatar(USER_ID())" />
              </v-avatar>
            </template>

            <v-sheet class="text-start" rounded="lg">
              <v-list density="compact">
                <template v-if="access.admin">
                  <v-list-item>
                    <v-list-item-title class="text-uppercase"
                      >{{ $t("community.commons.you_are_admin") }}
                    </v-list-item-title>
                    <template v-slot:append>
                      <v-icon color="amber" size="small"
                        >fa:fas fa-crown</v-icon
                      >
                    </template>
                  </v-list-item>

                  <v-divider></v-divider>
                </template>

                <v-list-item v-else-if="access.moderator">
                  <v-list-item-title class="text-uppercase"
                    >{{ $t("community.commons.you_are_moderator") }}
                  </v-list-item-title>
                  <template v-slot:append>
                    <v-icon color="success" size="small"
                      >admin_panel_settings
                    </v-icon>
                  </template>
                </v-list-item>

                <!-- profile -->

                <div v-if="profile" class="d-flex my-1 text-center">
                  <div class="w-50">
                    <small class="d-block">{{
                      $t("global.commons.followers")
                    }}</small><b>{{ profile.followers_count }}</b>
                  </div>
                  <div class="w-50">
                    <small class="d-block">{{
                      $t("global.commons.followings")
                    }}</small><b>{{ profile.following_count }}</b>
                  </div>
                </div>

                <!-- Invite -->

                <v-list-item @click="show_invite = true">
                  <v-list-item-title
                    >{{ $t("community.commons.invite_friend") }}
                  </v-list-item-title>
                </v-list-item>

                <!-- Nominate -->

                <v-list-item
                  :disabled="!is_verified_user"
                  @click="show_nominate = true"
                >
                  <v-list-item-title
                    >{{ $t("community.commons.nominate_friend") }}
                  </v-list-item-title>
                  <v-list-item-subtitle v-if="!is_verified_user"
                    >{{ $t("community.commons.request_nominate") }}
                  </v-list-item-subtitle>

                  <template v-slot:append v-if="is_verified_user">
                    <b class="text-success">{{ profile_credit }}x</b>
                  </template>
                </v-list-item>

                <template v-if="access.admin || access.moderator">
                  <v-divider></v-divider>
                  <v-list-item
                    @click.stop="
                      community_config.show_deletes =
                        !community_config.show_deletes
                    "
                  >
                    <v-list-item-title
                      >{{ $t("community.commons.show_deleted_posts") }}
                    </v-list-item-title>
                    <template v-slot:append>
                      <v-icon
                        :color="
                          community_config.show_deletes ? 'success' : undefined
                        "
                        >{{
                          community_config.show_deletes
                            ? "radio_button_checked"
                            : "radio_button_unchecked"
                        }}
                      </v-icon>
                    </template>
                  </v-list-item>
                </template>
              </v-list>
            </v-sheet>
          </v-menu>

          <!-- ▄▄▄▄▄▄▄▄▄▄▄▄▄ Home ▄▄▄▄▄▄▄▄▄▄▄▄▄ -->
          <router-link
            :class="
              modern
                ? {
                    'c-modern-bar__crumb -home': true,
                    '-current': !category && !topic && !pageTitle,
                  }
                : {
                    'd-block text-start': true,
                    'limited-text-300px': $vuetify.display.xs,
                    'limited-text-150px': !$vuetify.display.xs,
                  }
            "
            :to="{ name: 'CommunityHomePage' }"
            exact
            >{{
              modern
                ? $t("community.page.community")
                : $t("community.commons.categories")
            }}
          </router-link>

          <!-- ▄▄▄▄▄▄▄▄▄▄▄▄▄ Modern: current page without a category ▄▄▄▄▄▄▄▄▄▄▄▄▄ -->
          <template v-if="modern && pageTitle">
            <i aria-hidden="true" class="c-ms -s16 -dir c-modern-bar__sep"
              >chevron_right</i
            >
            <span aria-current="page" class="c-modern-bar__crumb -current">{{
              pageTitle
            }}</span>
          </template>

          <!-- ▄▄▄▄▄▄▄▄▄▄▄▄▄ Category ▄▄▄▄▄▄▄▄▄▄▄▄▄ -->

          <template v-if="category">
            <i
              v-if="modern"
              aria-hidden="true"
              class="c-ms -s16 -dir c-modern-bar__sep"
              >chevron_right</i
            >
            <v-icon v-else class="mx-1 d-none d-sm-block" size="small"
              >{{ $t("icons.chevron_next") }}
            </v-icon>

            <component
              :is="topic ? 'router-link' : 'span'"
              :class="
                modern
                  ? { 'c-modern-bar__crumb': true, '-current': !topic }
                  : {
                      'd-block text-start': true,
                      'limited-text-300px': $vuetify.display.xs,
                      'limited-text-150px': !$vuetify.display.xs,
                    }
              "
              :to="{
                name: window.$community.routes.COMMUNITY_CATEGORY_PAGE,
                params: {
                  category_id: category.id,
                  category_slug: Slugify.apply(category.title),
                },
              }"
              >{{ category.title }}
            </component>
          </template>

          <!-- ▄▄▄▄▄▄▄▄▄▄▄▄▄ Topic ▄▄▄▄▄▄▄▄▄▄▄▄▄ -->

          <template v-if="topic">
            <i
              v-if="modern"
              aria-hidden="true"
              class="c-ms -s16 -dir c-modern-bar__sep"
              >chevron_right</i
            >
            <v-icon v-else class="mx-1 d-none d-sm-block" size="small"
              >{{ $t("icons.chevron_next") }}
            </v-icon>

            <component
              :is="post ? 'router-link' : 'span'"
              :class="
                modern
                  ? { 'c-modern-bar__crumb': true, '-current': !post }
                  : {
                      'd-block text-start': true,
                      'limited-text-300px': $vuetify.display.xs,
                      'limited-text-150px': !$vuetify.display.xs,
                    }
              "
              :to="{
                name: window.$community.routes.COMMUNITY_TOPIC_PAGE,
                params: {
                  category_id: category.id,
                  category_slug: Slugify.apply(category.title),
                  topic_id: topic.id,
                  topic_slug: Slugify.apply(topic.title),
                },
              }"
              >{{ topic.title }}
            </component>
          </template>
          <!-- ▄▄▄▄▄▄▄▄▄▄▄▄▄ Post ▄▄▄▄▄▄▄▄▄▄▄▄▄ -->

          <template v-if="post">
            <i
              v-if="modern"
              aria-hidden="true"
              class="c-ms -s16 -dir c-modern-bar__sep"
              >chevron_right</i
            >
            <v-icon v-else class="mx-1 d-none d-sm-block" size="small"
              >{{ $t("icons.chevron_next") }}
            </v-icon>
            <v-avatar
              :size="24"
              class="hover-scale avatar-gradient -thin -black me-1"
            >
              <v-img :src="getUserAvatar(post.user_id)" />
            </v-avatar>

            <span
              :class="
                modern
                  ? 'c-modern-bar__crumb -current'
                  : {
                      'd-block text-start': true,
                      'limited-text-300px': $vuetify.display.xs,
                      'limited-text-150px': !$vuetify.display.xs,
                    }
              "
            >
              {{ $t("community.commons.post") }}

              <v-icon v-if="post.video" color="#111" size="small"
                >smart_display</v-icon
              >
              <v-icon v-if="post.voice" color="#111" size="small"
                >graphic_eq</v-icon
              >
              <v-icon v-if="post.image" color="#111" size="small">image</v-icon>
              <v-icon v-if="post.link" color="#111" size="small">link</v-icon>
            </span>
          </template>
        </nav>

        <!-- ▄▄▄▄▄▄▄▄▄▄▄▄▄ Modern: search (opens the community search panel) ▄▄▄▄▄▄▄▄▄▄▄▄▄ -->
        <template v-if="modern && hasSearch">
          <button
            class="c-modern-bar__search"
            type="button"
            @click="openSearch()"
          >
            <i aria-hidden="true" class="c-ms -s18">search</i>
            <span>{{ $t("community.page.search_placeholder") }}</span>
            <kbd>/</kbd>
          </button>
          <v-btn
            :aria-label="$t('global.commons.search')"
            class="c-modern-bar__search-icon"
            icon
            size="small"
            variant="text"
            @click="openSearch()"
          >
            <i aria-hidden="true" class="c-ms">search</i>
            <v-tooltip activator="parent" location="bottom">
              {{ $t("global.commons.search") }}
            </v-tooltip>
          </v-btn>
        </template>

        <!-- Other social channels -->
        <v-btn
          v-if="bot_telegram && bot_telegram.enable"
          :aria-label="$t('global.social_network.telegram')"
          :href="`https://t.me/${bot_telegram.channel}`"
          :size="modern ? 'small' : undefined"
          class="me-1"
          icon
          rel="noopener noreferrer"
          variant="text"
          target="_blank"
          ><img
            alt=""
            height="16"
            src="../../assets/trademark/telegram.svg"
            width="16"
          />

          <v-tooltip activator="parent" location="bottom">
            {{ $t("global.social_network.telegram") }}
          </v-tooltip>
        </v-btn>

        <!-- ▄▄▄▄▄▄▄▄▄▄▄▄▄ Modern: admin Insights switch, period and Manage menu ▄▄▄▄▄▄▄▄▄▄▄▄▄ -->
        <div v-if="modern && access.admin" class="c-modern-bar__admin">
          <span class="c-modern-bar__divider"></span>
          <button
            v-if="hasReport"
            :aria-checked="showReport ? 'true' : 'false'"
            :aria-label="$t('community.page.insights')"
            class="c-modern-bar__insights"
            role="switch"
            type="button"
            @click="$emit('update:showReport', !showReport)"
          >
            <i aria-hidden="true" class="c-ms -s18">insights</i>
            <span class="c-modern-bar__label">{{
              $t("community.page.insights")
            }}</span>
            <span aria-hidden="true" class="c-modern-bar__toggle"></span>
            <v-tooltip activator="parent" location="bottom">
              {{ $t("community.page.insights_hint") }}
            </v-tooltip>
          </button>

          <div
            v-if="hasReport && showReport"
            :aria-label="$t('community.page.insights_period')"
            class="c-modern-bar__period"
            role="group"
          >
            <button
              v-for="days in [7, 30]"
              :key="days"
              :aria-pressed="insightsDays === days ? 'true' : 'false'"
              type="button"
              @click="$emit('update:insightsDays', days)"
            >
              {{ $t("community.page.days_short", { days: days }) }}
            </button>
          </div>

          <v-menu
            content-class="c-modern-manage"
            location="bottom end"
            offset="10"
          >
            <template v-slot:activator="{ props }">
              <v-btn
                :aria-label="$t('community.page.manage')"
                icon
                size="small"
                v-bind="props"
                variant="text"
              >
                <i aria-hidden="true" class="c-ms">more_horiz</i>
                <v-tooltip activator="parent" location="bottom">
                  {{ $t("community.page.manage") }}
                </v-tooltip>
              </v-btn>
            </template>

            <div class="c-modern-manage__list" role="menu">
              <button
                class="c-modern-manage__item"
                role="menuitem"
                type="button"
                @click="openManage('telegram')"
              >
                <i aria-hidden="true" class="c-ms">send</i>
                {{ $t("community.commons.bot") }}
                <em>{{
                  bot_telegram?.enable
                    ? $t("community.page.on")
                    : $t("community.page.off")
                }}</em>
              </button>
              <button
                class="c-modern-manage__item"
                role="menuitem"
                type="button"
                @click="openManage('moderators')"
              >
                <i aria-hidden="true" class="c-ms">add_moderator</i>
                {{ $t("community.commons.moderators") }}
                <em v-if="moderators_count !== null">{{
                  numeralFormat(moderators_count, "0,0")
                }}</em>
              </button>
              <button
                v-if="hasEdit"
                :class="{ '-active': showEdit }"
                class="c-modern-manage__item"
                role="menuitem"
                type="button"
                @click="
                  category || topic
                    ? $emit('update:showEdit', !showEdit)
                    : openManage('profile')
                "
              >
                <i aria-hidden="true" class="c-ms">edit</i>
                {{ edit_label }}
              </button>
              <hr />
              <button
                class="c-modern-manage__item"
                role="menuitemcheckbox"
                :aria-checked="community_config.show_deletes ? 'true' : 'false'"
                type="button"
                @click="
                  community_config.show_deletes = !community_config.show_deletes
                "
              >
                <i aria-hidden="true" class="c-ms">delete_sweep</i>
                {{ $t("community.commons.show_deleted_posts") }}
                <em>{{
                  community_config.show_deletes
                    ? $t("community.page.on")
                    : $t("community.page.off")
                }}</em>
              </button>
            </div>
          </v-menu>
        </div>

        <template v-if="!modern && access.admin">
          <!-- Bot -->

          <v-btn
            v-if="hasBot"
            :color="showBot ? 'blue' : undefined"
            class="me-1"
            icon
            variant="text"
            @click="
              $emit('update:showBot', !showBot);
              $emit('update:showReport', false);
              $emit('update:showEdit', false);
            "
          >
            <v-icon size="small">fa:fas fa-robot</v-icon>

            <v-tooltip activator="parent" location="bottom">
              {{ $t("community.commons.bot") }}
            </v-tooltip>
          </v-btn>

          <!-- Moderators -->
          <v-btn
            :color="show_access ? 'blue' : undefined"
            class="me-1"
            icon
            variant="text"
            @click="show_access = !show_access"
          >
            <v-icon size="small">add_moderator</v-icon>

            <v-tooltip activator="parent" location="bottom">
              {{ $t("community.commons.moderators") }}
            </v-tooltip>
          </v-btn>

          <!-- Report / Statistics -->

          <v-btn
            v-if="hasReport"
            :color="showReport ? 'blue' : undefined"
            class="me-1"
            icon
            variant="text"
            @click="
              $emit('update:showReport', !showReport);
              $emit('update:showEdit', false);
              $emit('update:showBot', false);
            "
          >
            <v-icon size="small">donut_small</v-icon>

            <v-tooltip activator="parent" location="bottom">
              {{ $t("community.commons.analytics") }}
            </v-tooltip>
          </v-btn>
          <!-- Edit -->

          <v-btn
            v-if="hasEdit"
            :color="showEdit ? 'blue' : undefined"
            class="me-1"
            icon
            variant="text"
            @click="
              $emit('update:showEdit', !showEdit);
              $emit('update:showReport', false);
              $emit('update:showBot', false);
            "
          >
            <v-icon size="small">edit</v-icon>

            <v-tooltip activator="parent" location="bottom">
              {{ $t("community.commons.edit") }}
            </v-tooltip>
          </v-btn>

          <v-divider class="my-0 mx-1" vertical></v-divider>
        </template>

        <!-- Notification -->

        <v-btn
          v-if="is_topic && USER() && !modern"
          :aria-label="$t('community.commons.notify')"
          :color="notify ? 'amber' : undefined"
          :loading="busy_notify"
          :size="modern ? 'small' : undefined"
          class="me-1"
          icon
          variant="text"
          @click="toggleNotify()"
        >
          <v-icon size="small"
            >{{ notify ? "notifications_active" : "notifications_none" }}
          </v-icon>

          <v-tooltip activator="parent" location="bottom">
            {{ $t("community.commons.notify") }}
          </v-tooltip>
        </v-btn>
        <!-- Rule -->

        <v-btn
          v-if="is_topic && USER() && !modern"
          :aria-label="$t('community.commons.rules')"
          :color="showRule ? 'blue' : undefined"
          :size="modern ? 'small' : undefined"
          class="me-1"
          icon
          variant="text"
          @click="dialog_rule = true"
        >
          <v-icon size="small">gavel</v-icon>

          <v-tooltip activator="parent" location="bottom">
            {{ $t("community.commons.rules") }}
          </v-tooltip>
        </v-btn>

        <!-- Feeds -->
        <v-btn
          v-if="USER()"
          :aria-label="$t('community.commons.explore')"
          :class="{ 'c-modern-bar__action': modern }"
          :icon="!modern"
          :to="{ name: 'CommunityFeedPage' }"
          class="me-1"
          exact
          variant="text"
        >
          <i v-if="modern" aria-hidden="true" class="c-ms -s18">explore</i>
          <v-icon v-else size="small">explore</v-icon>
          <span v-if="modern" class="c-modern-bar__label">{{
            $t("community.commons.explore")
          }}</span>

          <v-tooltip activator="parent" location="bottom">
            {{ $t("community.commons.explore") }}
          </v-tooltip>
        </v-btn>

        <!-- Comments (Replies) -->
        <v-btn
          v-if="USER()"
          :aria-label="
            modern
              ? $t('community.page.your_comments')
              : $t('community.commons.my_feed')
          "
          :class="{ 'c-modern-bar__action': modern }"
          :icon="!modern"
          :to="{ name: 'CommunityMyCommentsPage' }"
          class="me-1"
          exact
          variant="text"
        >
          <i v-if="modern" aria-hidden="true" class="c-ms -s18"
            >question_answer</i
          >
          <v-icon v-else size="small">question_answer</v-icon>
          <span v-if="modern" class="c-modern-bar__label">{{
            $t("community.page.your_comments")
          }}</span>
          <v-tooltip activator="parent" location="bottom">
            {{
              modern
                ? $t("community.page.your_comments")
                : $t("community.commons.my_feed")
            }}
          </v-tooltip>
        </v-btn>
      </div>
    </div>

    <!-- ------------------------------------ Moderators / Admins ------------------------------------ -->

    <v-expand-transition>
      <div v-if="!modern && show_access">
        <c-access-controller
          :community="community"
          :shop="shop"
        ></c-access-controller>
      </div>
    </v-expand-transition>

    <!-- ------------------------------------ Blocked user ------------------------------------ -->
    <div v-if="block_at" :class="{ 'c-modern-wrap': modern }">
      <v-alert
        border="start"
        class="mt-8 text-subtitle-2"
        color="red"
        variant="flat"
        density="compact"
        >{{ $t("community.commons.blocked_message") }}:
        {{ getLocalTimeString(block_at) }}
        <br />
        <u-count-down :end="block_at_date"></u-count-down>
      </v-alert>
    </div>

    <!-- ████████████████████ Manage community (modern) ████████████████████ -->
    <c-community-manage-dialog
      v-if="modern && access.admin"
      v-model="manage_open"
      v-model:section="manage_section"
      :community="community"
      :shop="shop"
    ></c-community-manage-dialog>

    <!-- ████████████████████ Rule Dialog ████████████████████ -->
    <v-dialog
      v-if="dialog_rule"
      v-model="dialog_rule"
      :fullscreen="$vuetify.display.smAndDown"
      max-width="640"
      scrollable
    >
      <v-card min-height="420" class="text-start">
        <v-card-title class="d-flex align-center">
          {{ $t("community.commons.rules") }}
          <v-spacer></v-spacer>
          <v-btn icon size="large" @click="dialog_rule = false" variant="text">
            <v-icon>close</v-icon>
          </v-btn>
        </v-card-title>
        <v-card-text
          class="text-start"
          style="font-size: 16px; line-height: normal; color: #333"
          v-html="rule_html"
        >
        </v-card-text>
      </v-card>
    </v-dialog>

    <!-- ████████████████████ Invite Dialog ████████████████████ -->
    <v-dialog
      v-if="show_invite"
      v-model="show_invite"
      :fullscreen="$vuetify.display.smAndDown"
      max-width="820"
      scrollable
    >
      <v-card min-height="420">
        <v-card-title
          >{{ $t("community.commons.invite_friend") }}
          <v-spacer></v-spacer>
          <v-btn icon size="large" @click="show_invite = false" variant="text">
            <v-icon>close</v-icon>
          </v-btn>
        </v-card-title>

        <v-card-text
          class="text-start"
          style="font-size: 16px; line-height: normal; color: #333"
        >
          <p>{{ $t("community.invite.send_invite_msg") }}:</p>

          <div
            v-copy="invite_message + '\n\n' + invite_link"
            class="editable p-3 my-3"
            style="line-height: 1.8em"
          >
            {{ invite_message }}
            <br />
            {{ invite_link }}
          </div>

          <div class="text-center">
            <u-button-share-group
              :description="invite_message + '\n\n' + invite_link"
              :hashtags="`${community.name}`"
              :quote="invite_message"
              :title="`Invite you to ${
                community.name
              } ${SetupService.GetTwitterAccount()}`"
              :url="invite_link"
              class="mt-3"
              small
            ></u-button-share-group>
          </div>
        </v-card-text>
      </v-card>
    </v-dialog>

    <!-- ------------------------------------ Nominate Dialog ------------------------------------ -->
    <v-dialog
      v-if="show_nominate"
      v-model="show_nominate"
      :fullscreen="$vuetify.display.smAndDown"
      max-width="640"
      scrollable
    >
      <v-card min-height="420">
        <v-card-title>
          {{ $t("community.nominate.title") }}

          <v-spacer></v-spacer>
          <v-btn
            icon
            size="large"
            @click="show_nominate = false"
            variant="text"
          >
            <v-icon>close</v-icon>
          </v-btn>
        </v-card-title>

        <v-card-text
          class="text-start"
          style="font-size: 16px; line-height: normal; color: #333"
        >
          <p>{{ $t("community.nominate.note") }}</p>

          <p>
            {{ $t("community.nominate.remains_credit") }}
            :<br /><span class="text-h3 text-success"
              >{{ profile_credit }}x</span
            >
          </p>

          <v-alert v-if="profile_credit <= 0" type="info">
            {{ $t("community.nominate.no_credit_message") }}
          </v-alert>

          <c-user-input
            v-model:user="user_nominate"
            :class="{ disabled: profile_credit <= 0 }"
            :label="$t('community.nominate.user_nominate')"
            class="mt-3"
            exclude-me
            no-icon
            with-profile
          ></c-user-input>

          <v-alert v-if="user_nominate && !user_nominate.profile" type="error"
            >{{ $t("community.invite.not_have_profile_error") }}
          </v-alert>
          <v-alert
            v-else-if="user_nominate && user_nominate.profile.nominated_id"
            type="error"
            >{{ $t("community.invite.nominated_before_error") }}
          </v-alert>
          <v-alert
            v-else-if="user_nominate && user_nominate.profile.verified"
            type="error"
            >{{ $t("community.invite.verified_before_error") }}
          </v-alert>
        </v-card-text>
        <v-card-actions>
          <div class="widget-buttons">
            <v-btn
              :disabled="!can_nominate"
              :loading="busy_nominate"
              color="primary"
              size="x-large"
              variant="flat"
              @click="nominateUser()"
            >
              <v-icon class="me-1">group_add</v-icon>

              {{ $t("community.nominate.action") }}
              {{ user_nominate ? user_nominate.email : "" }}
            </v-btn>
          </div>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-col>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

import { CommunityURLs } from "@selldone/sdk-community/url/CommunityURLs";
import UButtonShareGroup from "../../ui/button/share/group/UButtonShareGroup.vue";
import UDenseCirclesUsers from "../../ui/dense-circles/users/UDenseCirclesUsers.vue";
import CAccessController from "../../community/access/controller/CAccessController.vue";
import UCountDown from "../../ui/count-down/UCountDown.vue";
import { DateConverter } from "@selldone/core-js/helper/date/DateConverter";
import { SmartConvertTextToHtml } from "@selldone/core-js/helper/html/HtmlHelper";
import CUserInput from "../../community/user/input/CUserInput.vue";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import AuthMixin from "@selldone/components-vue/mixin/auth/AuthMixin.ts";
import { Slugify } from "@selldone/core-js/utils/slugify/slugify.ts";
import { EventBus } from "@selldone/components-vue/utils/events/EventBus.ts";
import CCommunityManageDialog from "../manage/CCommunityManageDialog.vue";

/**
 * <c-breadcrumb>
 */
export default {
  name: "CBreadcrumb",
  mixins: [DateMixin, AuthMixin],
  components: {
    CCommunityManageDialog,
    CUserInput,
    UCountDown,
    CAccessController,
    UDenseCirclesUsers,
    UButtonShareGroup,
  },
  props: {
    shop: {},

    community: {
      required: true,
      type: Object,
    },

    category: {},
    topic: {},
    post: {},

    showRule: {
      type: Boolean,
      default: false,
    },
    showEdit: {
      type: Boolean,
      default: false,
    },
    showReport: {
      type: Boolean,
      default: false,
    },

    hasReport: {
      type: Boolean,
      default: false,
    },
    hasEdit: {
      type: Boolean,
      default: false,
    },
    hasBot: {
      type: Boolean,
      default: false,
    },

    showBot: {
      type: Boolean,
      default: false,
    },

    /** Modern official design: sticky full-width bar with Insights switch. */
    modern: Boolean,
    /** Modern: show the search field (the home hero has its own). */
    hasSearch: {
      type: Boolean,
      default: true,
    },
    /** Modern: last crumb for pages outside categories (Explore, Replies). */
    pageTitle: String,
    /** Modern: Insights period in days (kept by CLayout). */
    insightsDays: {
      type: Number,
      default: 7,
    },
  },

  data() {
    return {
      Slugify: Slugify,

      dialog_rule: false,

      show_invite: false,

      show_nominate: false,

      show_access: false,

      // Modern: settings, moderators and the Telegram bot in one dialog.
      manage_open: false,
      manage_section: "profile",

      // --------------------
      user_nominate: null,
      busy_nominate: false,
      busy_notify: false,

      // --------------------
    };
  },
  computed: {
    access() {
      return this.community.access;
    },

    is_topic() {
      return !!this.topic;
    },

    community_config() {
      return this.$store.getters.getCommunityConfiguration;
    },

    invite_message() {
      return this.$t("community.invite_message", {
        user: this.USER().name,
        community: this.community.title,
      });
    },

    invite_link() {
      return CommunityURLs.CommunityInviteLink(this.shop);
    },

    can_nominate() {
      return (
        this.profile_credit > 0 &&
        this.user_nominate &&
        this.user_nominate.profile &&
        !this.user_nominate.profile.nominated_id &&
        !this.user_nominate.profile.verified
      );
    },

    is_verified_user() {
      return (
        this.USER() &&
        this.USER().profile &&
        (this.USER().profile.nominated_id || this.USER().profile.verified)
      );
    },

    profile_credit() {
      return this.profile && this.profile.credit;
    },

    notify() {
      return this.topic && this.topic.action && this.topic.action.notify;
    },

    block_at() {
      return this.USER() && this.USER().block_at;
    },
    block_at_date() {
      return this.block_at && DateConverter.convertToLocalTime(this.block_at);
    },

    profile() {
      return this.USER() && this.USER().profile;
    },

    moderators_count() {
      const list = this.community.moderators_list;
      return Array.isArray(list) ? list.length : null;
    },
    edit_label() {
      if (this.topic) return this.$t("community.page.edit_topic");
      if (this.category) return this.$t("community.page.edit_category");
      return this.$t("community.community.edit");
    },
    bot_telegram() {
      return this.community.bots && this.community.bots["Telegram"];
    },

    rule_html() {
      return this.community.rule && SmartConvertTextToHtml(this.community.rule);
    },
  },

  methods: {
    openSearch() {
      EventBus.$emit("community:open-search"); // Handled by the modern CLayout.
    },
    openManage(section) {
      this.manage_section = section;
      this.manage_open = true;
    },
    //――――――――――――――――――――――――― Mention ―――――――――――――――――――――――――

    nominateUser() {
      this.busy_nominate = true;
      axios
        .post(window.CAPI.POST_COMMUNITY_NOMINATE(this.community.id), {
          email: this.user_nominate.email,
        })
        .then(({ data }) => {
          if (!data.error) {
            NotificationService.showSuccessAlert();
            this.user_nominate = null;
            this.USER().profile.credit--; // Decrement profile credit!
            this.show_nominate = false;
          } else {
            NotificationService.showErrorAlert(null, data.error_msg);
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_nominate = false;
        });
    },

    //――――――――――――――――――――――――― Set notify ―――――――――――――――――――――――――

    toggleNotify() {
      this.busy_notify = true;
      axios
        .post(
          window.CAPI.POST_COMMUNITY_TOPIC_NOTIFY(
            this.community.id,
            this.topic.id,
          ),
          {
            notify: !this.notify,
          },
        )
        .then(({ data }) => {
          if (!data.error) {
            NotificationService.showSuccessAlert();
            this.topic.action = data.action;
          } else {
            NotificationService.showErrorAlert(null, data.error_msg);
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_notify = false;
        });
    },
  },
};
</script>

<style lang="scss" scoped>
.c-breadcrumb {
  a {
    color: #0b6aaa;
  }
}

.-header {
  min-height: 74px;
  font-size: 14px;
  font-weight: 500;
}

// ━━━━━━━━━━━━━━━━━━ Modern community bar ━━━━━━━━━━━━━━━━━━
// The host lets the bar stick against the whole page, not this column.
.c-breadcrumb-host {
  display: contents;
}

.c-modern-bar {
  position: sticky;
  z-index: 5;
  top: var(--cm-header);
  margin-top: var(--cm-header);
  border-bottom: 1px solid var(--cm-line-2);
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: saturate(1.5) blur(10px);
  font-size: 13.5px;
}

.c-modern-bar__row {
  display: flex;
  align-items: center;
  gap: 4px;
  min-height: 56px;
}

.c-modern-bar__crumbs {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  min-width: 0;
  gap: 2px;
  color: var(--cm-muted);
  font-weight: 500;
}

.c-modern-bar__crumb {
  overflow: hidden;
  min-width: 48px;
  max-width: 240px;
  padding: 5px 7px;
  border-radius: 8px;
  color: var(--cm-ink-2) !important;
  text-decoration: none;
  text-overflow: ellipsis;
  white-space: nowrap;

  &:is(a):hover {
    background: var(--cm-cloud);
    color: var(--cm-ink) !important;
  }

  &.-current {
    color: var(--cm-ink) !important;
    font-weight: 600;
  }

  &.-home {
    flex: none;
  }
}

.c-modern-bar__sep {
  flex: none;
  color: #c4bfd6;
}

.c-modern-bar__search {
  display: flex;
  flex: 0 1 210px;
  align-items: center;
  gap: 8px;
  height: 36px;
  min-width: 0;
  margin-inline-end: 4px;
  padding-inline: 12px;
  border-radius: 10px;
  background: var(--cm-cloud);
  color: var(--cm-muted);
  text-align: start;

  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &:hover {
    color: var(--cm-ink-2);
  }
}

.c-modern-bar__search kbd {
  margin-inline-start: auto;
  padding: 1px 6px;
  border: 1px solid var(--cm-line);
  border-radius: 6px;
  background: #fff;
  color: var(--cm-muted);
  font: 600 11px/1.4 inherit;
  box-shadow: none;
}

.c-modern-bar__period {
  display: inline-flex;
  gap: 2px;
  padding: 3px;
  border-radius: 10px;
  background: var(--cm-indigo-soft);

  button {
    min-width: 38px;
    height: 30px;
    padding-inline: 8px;
    border-radius: 8px;
    color: var(--cm-indigo);
    font-size: 12.5px;
    font-weight: 600;

    &[aria-pressed="true"] {
      background: #fff;
      box-shadow: 0 1px 2px rgba(79, 70, 229, 0.25);
    }
  }
}

// Manage menu (renders in an overlay, so colors are literal).
.c-modern-manage__list {
  width: 256px;
  max-width: calc(100vw - 24px);
  padding: 6px;
  border-radius: 14px;
  background: #fff;
  box-shadow:
    0 18px 40px -12px rgba(18, 16, 42, 0.35),
    0 0 0 1px rgba(18, 16, 42, 0.06);
  text-align: start;

  hr {
    margin: 4px 6px;
    border: 0;
    border-top: 1px solid #e7e3f5;
  }
}

.c-modern-manage__item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 40px;
  padding: 9px 10px;
  border-radius: 9px;
  color: #12102a;
  font-size: 13.5px;
  text-align: start;

  .c-ms {
    color: #4c4661;
    font-size: 19px;
  }

  em {
    margin-inline-start: auto;
    color: #8e88a3;
    font-size: 12px;
    font-style: normal;
  }

  &:hover,
  &:focus-visible {
    background: #f3f2fc;
  }

  &.-active {
    background: #eef0ff;
    color: #4f46e5;

    .c-ms {
      color: #4f46e5;
    }
  }
}

.c-modern-bar__search-icon {
  display: none;
}

.c-modern-bar__action.v-btn {
  height: 36px;
  padding-inline: 10px;
  border-radius: 10px;
  color: var(--cm-ink-2);
  font-size: 13.5px;
  font-weight: 500;
  letter-spacing: 0;
  text-transform: none;
}

.c-modern-bar__action.v-btn--active {
  background: var(--cm-indigo-soft);
  color: var(--cm-indigo);
}

.c-modern-bar__label {
  margin-inline-start: 6px;
}

.c-modern-bar__admin {
  display: flex;
  order: 10; // Admin tools close the row.
  align-items: center;
  gap: 4px;
}

.c-modern-bar__divider {
  width: 1px;
  height: 22px;
  margin-inline: 4px;
  background: var(--cm-line);
}

.c-modern-bar__insights {
  display: inline-flex;
  align-items: center;
  height: 36px;
  padding-inline: 12px 6px;
  border: 1px solid var(--cm-line);
  border-radius: 10px;
  color: var(--cm-ink-2);
  font-weight: 600;

  &[aria-checked="true"] {
    border-color: var(--cm-indigo-line);
    background: var(--cm-indigo-soft);
    color: var(--cm-indigo);
  }
}

.c-modern-bar__toggle {
  position: relative;
  width: 32px;
  height: 18px;
  margin-inline-start: 10px;
  border-radius: 999px;
  background: #d6d3e2;
  transition: background-color 0.2s ease;

  &::after {
    content: "";
    position: absolute;
    top: 2px;
    inset-inline-start: 2px;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
    transition: transform 0.2s ease;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;

    &::after {
      transition: none;
    }
  }
}

.c-modern-bar__insights[aria-checked="true"] .c-modern-bar__toggle {
  background: var(--cm-indigo);

  &::after {
    transform: translateX(14px);
  }
}

.v-locale--is-rtl
  .c-modern-bar__insights[aria-checked="true"]
  .c-modern-bar__toggle::after {
  transform: translateX(-14px);
}

@media (max-width: 960px) {
  .c-modern-bar__label {
    display: none;
  }

  .c-modern-bar__action.v-btn {
    min-width: 36px;
    padding-inline: 0;
  }

  .c-modern-bar__insights {
    padding-inline-start: 8px;
  }

  .c-modern-bar__search {
    display: none;
  }

  .c-modern-bar__search-icon {
    display: inline-flex;
  }

  .c-modern-bar__crumb {
    max-width: 150px;
  }
}

// Phones: breadcrumb on its own row, every action still reachable; no sticking.
@media (max-width: 600px) {
  .c-modern-bar {
    position: relative;
    top: auto;
  }

  .c-modern-bar__row {
    flex-wrap: wrap;
    gap: 0;
    padding-block: 6px;
  }

  .c-modern-bar__divider {
    display: none;
  }

  .c-modern-bar__insights {
    padding-inline: 6px 4px;
  }

  .c-modern-bar__toggle {
    margin-inline-start: 6px;
  }

  .c-modern-bar__period button {
    min-width: 32px;
    padding-inline: 6px;
  }

  .c-modern-bar__row .v-btn {
    width: 38px;
    min-width: 38px;
    height: 38px;
    margin-inline-end: 0 !important;
  }

  .c-modern-bar__crumbs {
    flex-basis: 100%;
    min-height: 40px;
  }
}
</style>
