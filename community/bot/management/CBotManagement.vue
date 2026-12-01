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
  <section v-if="modern" :inert="!access?.admin" class="c-bot text-start">
    <header class="c-bot__head">
      <span aria-hidden="true" class="c-bot__logo">
        <i class="c-ms">send</i>
      </span>
      <div class="c-bot__intro">
        <h4>{{ $t("community.page.bot_title") }}</h4>
        <p>{{ $t("community.page.bot_intro") }}</p>
      </div>
      <span :class="'-' + status" class="c-bot__status">
        <span aria-hidden="true" class="c-bot__dot"></span>
        {{ $t(`community.page.bot_status_${status}`) }}
      </span>
    </header>

    <div v-if="!official_telegram_bot" class="c-bot__notice -error" role="alert">
      <i aria-hidden="true" class="c-ms -s18">warning</i>
      <p>{{ $t("community.page.bot_unavailable") }}</p>
    </div>
    <div v-else-if="status === 'paused'" class="c-bot__notice" role="status">
      <i aria-hidden="true" class="c-ms -s18">info</i>
      <p>{{ $t("community.page.bot_paused_notice") }}</p>
    </div>
    <div v-if="telegram?.errors" class="c-bot__notice -error" role="status">
      <i aria-hidden="true" class="c-ms -s18">report</i>
      <p>
        {{
          $t("community.page.bot_errors", {
            count: numeralFormat(telegram.errors, "0,0"),
            limit: ERRORS_LIMIT,
          })
        }}
      </p>
    </div>

    <ol class="c-bot__steps">
      <li>
        <span aria-hidden="true" class="c-bot__num">1</span>
        <div class="c-bot__step">
          <h5>{{ $t("community.page.bot_step_add") }}</h5>
          <p>{{ $t("community.page.bot_step_add_help") }}</p>
          <div v-if="official_telegram_bot" class="c-bot__handle">
            <code dir="ltr">@{{ official_telegram_bot }}</code>
            <button
              v-copy="'@' + official_telegram_bot"
              :aria-label="$t('community.page.bot_copy')"
              type="button"
            >
              <i aria-hidden="true" class="c-ms -s16">content_copy</i>
              <v-tooltip activator="parent" location="top">
                {{ $t("community.page.bot_copy") }}
              </v-tooltip>
            </button>
          </div>
        </div>
      </li>
      <li>
        <span aria-hidden="true" class="c-bot__num">2</span>
        <div class="c-bot__step">
          <h5>
            <label for="c-bot-channel">{{
              $t("community.page.bot_step_channel")
            }}</label>
          </h5>
          <p>{{ $t("community.page.bot_step_channel_help") }}</p>
          <v-text-field
            id="c-bot-channel"
            v-model="telegram_channel"
            :readonly="telegram_lock"
            autocomplete="off"
            class="c-bot__field"
            color="primary"
            dir="ltr"
            hide-details
            placeholder="channel_name"
            prefix="@"
            variant="underlined"
            @blur="telegram_channel = channel_name"
          >
            <template v-slot:append-inner>
              <button
                :aria-label="
                  $t(
                    telegram_lock
                      ? 'community.page.bot_unlock'
                      : 'community.page.bot_lock',
                  )
                "
                :aria-pressed="telegram_lock ? 'true' : 'false'"
                class="c-bot__lock"
                type="button"
                @click="telegram_lock = !telegram_lock"
              >
                <i aria-hidden="true" class="c-ms -s18">{{
                  telegram_lock ? "lock" : "lock_open"
                }}</i>
              </button>
            </template>
          </v-text-field>
        </div>
      </li>
      <li>
        <span aria-hidden="true" class="c-bot__num">3</span>
        <div class="c-bot__step -row">
          <div>
            <h5 id="c-bot-publish">{{ $t("community.page.bot_step_publish") }}</h5>
            <p>{{ $t("community.page.bot_step_publish_help") }}</p>
          </div>
          <v-switch
            v-model="telegram_enable"
            aria-labelledby="c-bot-publish"
            class="c-bot__switch"
            color="success"
            hide-details
            inset
          ></v-switch>
        </div>
      </li>
    </ol>

    <footer class="c-bot__foot">
      <a
        v-if="telegram?.channel"
        :href="`https://t.me/${telegram.channel}`"
        class="c-bot__link"
        rel="noopener noreferrer"
        target="_blank"
      >
        {{ $t("community.page.bot_open_channel") }}
        <i aria-hidden="true" class="c-ms -s16 -dir">north_east</i>
      </a>
      <v-btn
        :disabled="!channel_name || !official_telegram_bot"
        :loading="busy"
        class="c-modern-btn -primary ms-auto"
        variant="flat"
        @click="saveBot('Telegram', channel_name, telegram_enable)"
      >
        <i aria-hidden="true" class="c-ms -s18">save</i>
        {{ $t("global.actions.save") }}
      </v-btn>
    </footer>
  </section>

  <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ Classic ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->
  <v-container
    v-else
    :class="{ 'pointer-event-none': community && !access.admin }"
    class="text-start"
  >
    <div class="widget-box">
      <u-widget-header icon="fa:fab fa-telegram" title="Telegram channel">
      </u-widget-header>

      <p class="mt-3" dir="ltr">
        Auto publish post on your Telegram channel. <br />

        1. add <b>@{{ official_telegram_bot }}</b> bot to
        <b>your channel</b> and set send post permission. <br />
        2. Past your <b>channel name</b> here and click <b>save</b>.
      </p>
      <p v-if="telegram && telegram.errors" dir="ltr">
        Send errors: <b class="text-danger">{{ telegram.errors }}</b> / limit is
        30! System auto disable the publishing if your bot reach this limit. If
        this happen you should re-enable it manually.
      </p>
      <v-alert
        v-if="telegram && !telegram.enable"
        border="start"
        color="red"
        type="error"
      >
        Telegram bot disabled to publish on this channel! Check your channel
        name and set the channel again.
      </v-alert>

      <v-switch
        v-model="telegram_enable"
        :label="telegram_enable ? 'Enable' : 'Disable'"
        class="mb-3"
        color="success"
        messages="Publish on the telegram channel"
      ></v-switch>

      <v-text-field
        v-model="telegram_channel"
        :prepend-inner-icon="telegram_lock ? 'lock' : 'lock_open'"
        :readonly="telegram_lock"
        label="Telegram channel"
        messages="Past your channel name here"
        placeholder="Your channel name without @..."
        prefix="@"
        @click:prepend-inner="telegram_lock = !telegram_lock"
        variant="underlined"
      >
      </v-text-field>

      <div class="widget-buttons">
        <v-btn
          :disabled="!telegram_channel"
          :loading="busy"
          color="primary"
          size="x-large"
          @click="saveBot('Telegram', telegram_channel, telegram_enable)"
        >
          <v-icon start>save</v-icon>
          {{ $t("global.actions.save") }}
        </v-btn>
      </div>
    </div>
  </v-container>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

import { SetupService } from "@selldone/core-js/server/SetupService.ts";

/** Failed sends after which the server stops publishing (CommunitySocialBotJob). */
const ERRORS_LIMIT = 30;

export default {
  name: "CBotManagement",
  mixins: [],
  components: {},

  props: {
    community: {}, // In the add if be null.
    /** Modern official design (community manage dialog). */
    modern: Boolean,
  },

  data() {
    return {
      ERRORS_LIMIT: ERRORS_LIMIT,
      busy: false,

      telegram_enable: true,
      telegram_channel: null,
      telegram_lock: false,
    };
  },

  computed: {
    access() {
      return this.community && this.community.access;
    },

    bots() {
      return this.community && this.community.bots;
    },
    telegram() {
      return this.bots && this.bots.Telegram;
    },
    official_telegram_bot() {
      return SetupService.GetOfficialBotTelegram();
    },
    /** The username without a pasted @ or t.me link. */
    channel_name() {
      return (this.telegram_channel || "")
        .trim()
        .replace(/^(https?:\/\/)?(www\.)?t(elegram)?\.me\//i, "")
        .replace(/^@/, "")
        .replace(/\/+$/, "");
    },
    /** live: publishing, paused: saved but off, none: no channel yet. */
    status() {
      if (!this.telegram?.channel) return "none";
      return this.telegram.enable ? "live" : "paused";
    },
  },

  watch: {},

  created() {
    if (this.telegram) {
      this.telegram_enable = this.telegram.enable;
      this.telegram_channel = this.telegram.channel;
      this.telegram_lock = !!this.telegram.channel;
    } else {
      this.telegram_lock = false;
    }
  },
  mounted() {},

  methods: {
    //――――――――――――――――――――――― Set bot config ―――――――――――――――――――――――

    saveBot(driver, channel, enable) {
      this.busy = true;

      axios
        .post(window.CAPI.POST_COMMUNITY_BOTS_EDIT(this.community.id, driver), {
          channel: channel,
          enable: enable,
        })
        .then(({ data }) => {
          if (!data.error) {
            this.community.bots = data.bots;
            this.$emit("update:bot", data.bot);

            NotificationService.showSuccessAlert();
          } else {
            // The bots endpoint names its message error_ms.
            NotificationService.showErrorAlert(
              null,
              data.error_msg || data.error_ms,
            );
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy = false;
        });
    },
  },
};
</script>

<style lang="scss" scoped>
// ━━━━━━━━━━━━━━━━━━ Modern ━━━━━━━━━━━━━━━━━━
.c-bot {
  padding: 24px;
  border: 1px solid var(--cm-line);
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 1px 2px rgba(18, 16, 42, 0.04);
}

.c-bot__head {
  display: flex;
  align-items: flex-start;
  gap: 14px;
}

.c-bot__logo {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: linear-gradient(160deg, #37aee2 0%, #1e96c8 100%);
  color: #fff;

  .c-ms {
    transform: translate(-1px, 1px) rotate(-28deg);
  }
}

.c-bot__intro {
  flex: 1 1 auto;
  min-width: 0;

  h4 {
    margin: 0;
    color: var(--cm-ink);
    font-size: 16px;
    font-weight: 650;
  }

  p {
    margin: 3px 0 0;
    color: var(--cm-ink-2);
    font-size: 13.5px;
    line-height: 1.55;
  }
}

.c-bot__status {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 7px;
  height: 28px;
  padding-inline: 10px 12px;
  border-radius: 999px;
  background: var(--cm-cloud);
  color: var(--cm-ink-2);
  font-size: 12.5px;
  font-weight: 600;

  &.-live {
    background: var(--cm-success-soft);
    color: var(--cm-success);
  }

  &.-paused {
    background: #fff5e0;
    color: #9a5b00;
  }
}

.c-bot__dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
  opacity: 0.85;
}

.c-bot__notice {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-top: 18px;
  padding: 12px 14px;
  border-radius: 12px;
  background: var(--cm-cloud);
  color: var(--cm-ink-2);
  font-size: 13.5px;
  line-height: 1.55;

  p {
    margin: 0;
  }

  .c-ms {
    margin-top: 1px;
    color: var(--cm-indigo);
  }

  &.-error {
    background: #fdeeee;
    color: #8a1c1c;

    .c-ms {
      color: #c62828;
    }
  }
}

.c-bot__steps {
  margin: 22px 0 0;
  padding: 0;
  list-style: none;

  > li {
    position: relative;
    display: flex;
    gap: 14px;
    padding-bottom: 22px;

    // The line joining the step numbers.
    &:not(:last-child)::before {
      position: absolute;
      top: 32px;
      bottom: 4px;
      inset-inline-start: 13.5px;
      width: 1px;
      background: var(--cm-line);
      content: "";
    }

    &:last-child {
      padding-bottom: 0;
    }
  }
}

.c-bot__num {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--cm-indigo-soft);
  color: var(--cm-indigo);
  font-size: 13px;
  font-weight: 700;
}

.c-bot__step {
  flex: 1 1 auto;
  min-width: 0;
  padding-top: 3px;

  h5 {
    margin: 0;
    color: var(--cm-ink);
    font-size: 14.5px;
    font-weight: 600;
  }

  p {
    margin: 3px 0 0;
    color: var(--cm-muted);
    font-size: 13px;
    line-height: 1.55;
  }

  &.-row {
    display: flex;
    align-items: center;
    gap: 16px;

    > div:first-child {
      flex: 1 1 auto;
      min-width: 0;
    }
  }
}

// Keeps the inset track's full width beside the text.
.c-bot__switch {
  flex: 0 0 auto;
}

.c-bot__handle {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 10px;
  padding: 4px 4px 4px 12px;
  border: 1px solid var(--cm-line);
  border-radius: 10px;
  background: var(--cm-band);

  code {
    padding: 0;
    background: none;
    color: var(--cm-ink);
    font-size: 13.5px;
    font-weight: 600;
  }

  button {
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border-radius: 8px;
    color: var(--cm-muted);

    &:hover {
      background: #fff;
      color: var(--cm-indigo);
    }
  }
}

.c-bot__field {
  max-width: 360px;
  margin-top: 6px;

  :deep(.v-field__input),
  :deep(.v-text-field__prefix) {
    font-size: 15px;
  }
}

.c-bot__lock {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  color: var(--cm-muted);

  &[aria-pressed="false"] {
    color: var(--cm-indigo);
  }

  &:hover {
    background: var(--cm-cloud);
  }
}

.c-bot__foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-top: 24px;
  padding-top: 18px;
  border-top: 1px solid var(--cm-line-2);
}

.c-bot__link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--cm-indigo);
  font-size: 13.5px;
  font-weight: 600;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
}

@media (max-width: 600px) {
  .c-bot {
    padding: 18px 16px;
  }

  // Logo and status on the first row, the introduction below them.
  .c-bot__head {
    flex-wrap: wrap;
  }

  .c-bot__status {
    margin-inline-start: auto;
  }

  .c-bot__intro {
    flex-basis: 100%;
    order: 1;
  }
}
</style>
