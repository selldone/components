<template>
  <!-- Connecting an AI agent, as the Launch plan's connected path; the picture above it lives in the plan. -->
  <section class="s-onboarding-ai text-start">
    <ol class="s-onboarding-ai__steps">
      <li class="s-onboarding-ai__point" :class="{ 'is-done': connected }">
        <span class="s-onboarding-ai__mark" aria-hidden="true"
          ><svg v-if="connected" viewBox="0 0 24 24" width="14" height="14">
            <path d="M5.5 12.5l4.2 4.2 8.8-9.2" /></svg
          ><template v-else>1</template></span
        >
        <div class="s-onboarding-ai__step-content">
          <h5>
            {{ $t("onboarding.modern.ai.copy_title")
            }}<span v-if="connected" class="d-sr-only">
              · {{ $t("onboarding.modern.plan.status.done") }}</span
            >
          </h5>
          <div v-if="mcp_url" class="s-onboarding-ai__endpoint">
            <label :for="'onboarding-mcp-url-' + shop.id">{{
              $t("onboarding.modern.ai.server_url")
            }}</label>
            <div class="s-onboarding-ai__copy-row">
              <textarea
                :id="'onboarding-mcp-url-' + shop.id"
                ref="urlField"
                :value="mcp_url"
                readonly
                rows="1"
                dir="ltr"
                spellcheck="false"
                @focus="$event.target.select()"
              />
              <v-btn
                class="sd-modern-button sd-modern-button--primary"
                color="primary"
                variant="flat"
                :prepend-icon="
                  copy_state === 'copied' ? 'check' : 'content_copy'
                "
                :loading="copy_state === 'copying'"
                @click="copyUrl"
              >
                {{
                  $t(
                    copy_state === "copied"
                      ? "onboarding.modern.ai.copied"
                      : "onboarding.modern.ai.copy_url",
                  )
                }}
              </v-btn>
            </div>
            <p class="s-onboarding-ai__feedback" role="status">
              {{
                copy_state === "failed"
                  ? $t("onboarding.modern.ai.copy_fallback")
                  : ""
              }}
            </p>
            <p v-if="local_url" class="s-onboarding-ai__local-note">
              {{ $t("onboarding.modern.ai.local_url") }}
            </p>
          </div>
          <p v-else role="status" class="s-onboarding-ai__unavailable">
            {{
              $t(
                loading
                  ? "onboarding.modern.ai.loading"
                  : "onboarding.modern.ai.unavailable",
              )
            }}
          </p>
        </div>
      </li>

      <li class="s-onboarding-ai__point" :class="{ 'is-done': connected }">
        <span class="s-onboarding-ai__mark" aria-hidden="true"
          ><svg v-if="connected" viewBox="0 0 24 24" width="14" height="14">
            <path d="M5.5 12.5l4.2 4.2 8.8-9.2" /></svg
          ><template v-else>2</template></span
        >
        <div class="s-onboarding-ai__step-content">
          <h5>
            {{
              $t("onboarding.modern.ai.add_title", {
                provider: provider_label,
              })
            }}<span v-if="connected" class="d-sr-only">
              · {{ $t("onboarding.modern.plan.status.done") }}</span
            >
          </h5>
          <div
            class="s-onboarding-ai__providers"
            role="group"
            :aria-label="$t('onboarding.modern.ai.choose_agent')"
          >
            <button
              v-for="item in providers"
              :key="item.code"
              type="button"
              :aria-pressed="provider === item.code"
              @click="provider = item.code"
            >
              <img
                :src="'/assets/img/mcp-agents/' + item.code + '.svg'"
                width="22"
                height="22"
                alt=""
              />
              {{ item.label }}
            </button>
          </div>
          <p>{{ $t("onboarding.modern.ai.add_" + provider) }}</p>
          <v-btn
            :href="provider_guide"
            target="_blank"
            rel="noopener noreferrer"
            class="sd-modern-button sd-modern-button--inline"
            color="primary"
            variant="text"
          >
            {{
              $t("onboarding.modern.ai.provider_guide", {
                provider: provider_label,
              })
            }}<v-icon end size="15">north_east</v-icon>
          </v-btn>
        </div>
      </li>

      <li class="s-onboarding-ai__point" :class="{ 'is-done': connected }">
        <span class="s-onboarding-ai__mark" aria-hidden="true"
          ><svg v-if="connected" viewBox="0 0 24 24" width="14" height="14">
            <path d="M5.5 12.5l4.2 4.2 8.8-9.2" /></svg
          ><template v-else>3</template></span
        >
        <div class="s-onboarding-ai__step-content">
          <h5>
            {{ $t("onboarding.modern.ai.authorize_title")
            }}<span v-if="connected" class="d-sr-only">
              · {{ $t("onboarding.modern.plan.status.done") }}</span
            >
          </h5>
          <p>{{ $t("onboarding.modern.ai.authorize_description") }}</p>
          <div class="s-onboarding-ai__status" :aria-busy="loading">
            <p role="status" :class="{ 'is-on': connected }">
              <i aria-hidden="true" />{{
                $t(
                  error
                    ? "onboarding.modern.ai.refresh_error"
                    : connected
                      ? "onboarding.modern.ai.connected"
                      : "onboarding.modern.ai.check_connection",
                )
              }}
            </p>
            <v-btn
              class="sd-modern-button sd-modern-button--inline"
              color="primary"
              variant="text"
              prepend-icon="refresh"
              :loading="loading"
              @click="$emit('refresh')"
              >{{ $t("onboarding.modern.ai.refresh") }}</v-btn
            >
          </div>
          <v-btn
            :to="{
              name: 'BPageShopDashboard',
              params: { shop_id: shop.id },
              query: { dashboard: 'ai-agents' },
            }"
            target="_blank"
            rel="noopener noreferrer"
            class="sd-modern-button sd-modern-button--inline"
            color="primary"
            variant="text"
          >
            {{ $t("onboarding.modern.ai.manage")
            }}<v-icon end size="15">north_east</v-icon>
          </v-btn>
        </div>
      </li>

      <li class="s-onboarding-ai__point">
        <span class="s-onboarding-ai__mark" aria-hidden="true">4</span>
        <div class="s-onboarding-ai__step-content">
          <h5>{{ $t("onboarding.modern.ai.layout_title") }}</h5>
          <p>{{ $t("onboarding.modern.ai.layout_description") }}</p>

          <section
            class="sd-modern-illustration s-onboarding-ai__offer"
            :aria-labelledby="'onboarding-layout-offer-' + shop.id"
          >
            <!-- One layout fanning out to several stores; inert artwork only. -->
            <div class="s-onboarding-ai__offer-art" aria-hidden="true">
              <div class="s-onboarding-ai__mini-layout">
                <span class="s-onboarding-ai__mini-bar"><i /><i /><i /></span>
                <span class="s-onboarding-ai__mini-hero" />
                <span class="s-onboarding-ai__mini-grid"><i /><i /><i /></span>
                <span class="s-onboarding-ai__mini-badge">{{
                  $t("onboarding.modern.ai.offer_badge")
                }}</span>
              </div>
              <svg
                class="s-onboarding-ai__fan"
                viewBox="0 0 40 94"
                preserveAspectRatio="none"
                fill="none"
                focusable="false"
              >
                <path d="M0 47 C22 47 18 13 40 13" />
                <path d="M0 47 H40" />
                <path d="M0 47 C22 47 18 81 40 81" />
              </svg>
              <div class="s-onboarding-ai__mini-stores">
                <span v-for="n in 3" :key="n">
                  <svg
                    class="sd-modern-illustration__icon"
                    viewBox="0 0 24 24"
                    focusable="false"
                  >
                    <path
                      d="M4 9.5h16M5 9.5 6.5 4h11L19 9.5M6 9.5V20h12V9.5M10 20v-5h4v5"
                    />
                  </svg>
                </span>
              </div>
            </div>
            <div class="s-onboarding-ai__offer-copy">
              <span class="s-onboarding-ai__offer-eyebrow"
                ><v-icon size="15" aria-hidden="true">auto_awesome</v-icon
                >{{ $t("onboarding.modern.ai.offer_eyebrow") }}</span
              >
              <h6 :id="'onboarding-layout-offer-' + shop.id">
                {{ $t("onboarding.modern.ai.offer_title") }}
              </h6>
              <p>{{ $t("onboarding.modern.ai.offer_body") }}</p>
              <ul class="s-onboarding-ai__offer-facts">
                <li v-for="fact in offer_facts" :key="fact">
                  <v-icon size="15" aria-hidden="true">check</v-icon
                  >{{ $t("onboarding.modern.ai." + fact) }}
                </li>
              </ul>
              <p class="s-onboarding-ai__offer-more">
                <span>{{ $t("onboarding.modern.ai.offer_more") }}</span>
                <a
                  class="s-onboarding-ai__link"
                  href="/premium"
                  target="_blank"
                  rel="noopener noreferrer"
                  >{{ $t("onboarding.modern.ai.offer_premium")
                  }}<v-icon size="13" aria-hidden="true">north_east</v-icon></a
                >
              </p>
            </div>
          </section>

          <p class="s-onboarding-ai__prompt-label">
            {{ $t("onboarding.modern.ai.layout_prompt_label") }}
          </p>
          <p ref="promptText" class="s-onboarding-ai__prompt" dir="auto">
            {{ layout_prompt }}
          </p>
          <div class="s-onboarding-ai__prompt-actions">
            <v-btn
              class="sd-modern-button sd-modern-button--primary"
              color="primary"
              variant="flat"
              :prepend-icon="
                prompt_state === 'copied' ? 'check' : 'content_copy'
              "
              :loading="prompt_state === 'copying'"
              @click="copyPrompt"
            >
              {{
                $t(
                  prompt_state === "copied"
                    ? "onboarding.modern.ai.copied"
                    : "onboarding.modern.ai.copy_prompt",
                )
              }}
            </v-btn>
            <a
              class="s-onboarding-ai__link"
              href="https://github.com/selldone/storefront"
              target="_blank"
              rel="noopener noreferrer"
              ><v-icon size="16" aria-hidden="true">code</v-icon
              >{{ $t("onboarding.modern.ai.layout_repo")
              }}<v-icon size="13" aria-hidden="true">north_east</v-icon></a
            >
          </div>
          <p class="s-onboarding-ai__feedback" role="status">
            {{
              prompt_state === "failed"
                ? $t("onboarding.modern.ai.prompt_fallback")
                : ""
            }}
          </p>
        </div>
      </li>
    </ol>
  </section>
</template>

<script lang="ts">
export default {
  name: "ShopOnboardingAiTab",
  emits: ["refresh"],
  props: {
    shop: { type: Object, required: true },
    connection: { type: Object, default: null },
    loading: Boolean,
    error: Boolean,
  },
  data: () => ({
    provider: "chatgpt",
    copy_state: "",
    copy_request: 0,
    prompt_state: "",
    prompt_request: 0,
    disposed: false,
    offer_facts: ["offer_layout", "offer_stores", "offer_hosting"],
  }),
  computed: {
    providers() {
      return [
        { code: "chatgpt", label: "ChatGPT" },
        { code: "claude", label: "Claude" },
        { code: "custom", label: this.$t("onboarding.modern.ai.other_agent") },
      ];
    },
    provider_label() {
      return this.providers.find((item) => item.code === this.provider)?.label;
    },
    provider_guide() {
      return {
        chatgpt:
          "https://developers.openai.com/api/docs/guides/custom-mcp-server",
        claude:
          "https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp",
        custom: "https://selldone.com/mcp",
      }[this.provider];
    },
    mcp_url() {
      const value = this.connection?.mcp_url;
      if (typeof value !== "string") return "";
      try {
        const url = new URL(value);
        if (url.username || url.password || url.search || url.hash) return "";
        if (
          url.protocol !== "https:" &&
          !(
            url.protocol === "http:" &&
            ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
          )
        )
          return "";
        return url.href;
      } catch {
        return "";
      }
    },
    local_url() {
      return (
        this.mcp_url &&
        ["localhost", "127.0.0.1", "[::1]"].includes(
          new URL(this.mcp_url).hostname,
        )
      );
    },
    connected() {
      return (
        Number.isInteger(this.connection?.active_connections) &&
        this.connection.active_connections > 0
      );
    },
    layout_prompt() {
      return this.$t("onboarding.modern.ai.layout_prompt", {
        shop: "#" + this.shop.id,
      });
    },
  },
  watch: {
    "shop.id": {
      flush: "sync",
      handler() {
        this.provider = "chatgpt";
        this.resetCopy();
      },
    },
    mcp_url: {
      flush: "sync",
      handler() {
        this.resetCopy();
      },
    },
    // A new shop or language changes the prompt; drop the old copy result.
    layout_prompt: {
      flush: "sync",
      handler() {
        this.resetPrompt();
      },
    },
  },
  beforeUnmount() {
    this.disposed = true;
    this.resetCopy();
    this.resetPrompt();
  },
  methods: {
    resetCopy() {
      this.copy_request++;
      this.copy_state = "";
    },
    resetPrompt() {
      this.prompt_request++;
      this.prompt_state = "";
    },
    async copyPrompt() {
      if (this.prompt_state === "copying" || this.disposed) return;
      const value = this.layout_prompt;
      const request = ++this.prompt_request;
      this.prompt_state = "copying";
      try {
        await navigator.clipboard.writeText(value);
        if (!this.disposed && request === this.prompt_request)
          this.prompt_state = "copied";
      } catch {
        if (this.disposed || request !== this.prompt_request) return;
        this.prompt_state = "failed";
        // Clipboard can be denied; leave the exact prompt selected for manual copy.
        const node = this.$refs.promptText;
        const selection = window.getSelection?.();
        if (!node || !selection) return;
        const range = document.createRange();
        range.selectNodeContents(node);
        selection.removeAllRanges();
        selection.addRange(range);
      }
    },
    async copyUrl() {
      if (!this.mcp_url || this.copy_state === "copying" || this.disposed)
        return;
      const value = this.mcp_url;
      const request = ++this.copy_request;
      this.copy_state = "copying";
      try {
        await navigator.clipboard.writeText(value);
        if (!this.disposed && request === this.copy_request)
          this.copy_state = "copied";
      } catch {
        if (this.disposed || request !== this.copy_request) return;
        this.copy_state = "failed";
        await this.$nextTick();
        if (this.disposed || request !== this.copy_request) return;
        this.$refs.urlField?.focus();
        this.$refs.urlField?.select();
      }
    },
  },
};
</script>

<style lang="scss" scoped>
.s-onboarding-ai {
  min-width: 0;
  font-size: 13px;
  line-height: 1.6;
  h5 {
    font: inherit;
    font-weight: 500;
    margin: 0 0 6px;
  }
  p {
    margin: 0;
  }
  &__step-content > p,
  &__feedback,
  &__local-note {
    color: var(--sd-modern-muted);
  }
  &__providers {
    display: flex;
    flex-wrap: wrap;
    gap: 9px;
    margin: 6px 0 10px;
  }
  &__providers button {
    display: flex;
    align-items: center;
    gap: 9px;
    min-height: 40px;
    padding: 8px 14px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 10px;
    color: inherit;
    background: rgb(var(--v-theme-surface));
    font: inherit;
    &[aria-pressed="true"] {
      border-color: rgb(var(--v-theme-primary));
      background: rgba(var(--v-theme-primary), 0.04);
    }
    &:focus-visible {
      outline: 2px solid rgb(var(--v-theme-primary));
      outline-offset: 3px;
    }
    img {
      object-fit: contain;
    }
  }
  // The Launch plan's path: points joined by one line, green once the agent is connected.
  &__steps {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  &__point {
    --point-line: rgba(var(--v-theme-on-surface), 0.12);
    position: relative;
    display: grid;
    grid-template-columns: 30px minmax(0, 1fr);
    column-gap: 16px;
    padding-bottom: 26px;
    &:not(:last-child)::before {
      content: "";
      position: absolute;
      inset-inline-start: 14px;
      top: 32px;
      bottom: 2px;
      width: 2px;
      border-radius: 1px;
      background: var(--point-line);
    }
    &:last-child {
      padding-bottom: 0;
    }
    &.is-done {
      --point-line: color-mix(
        in srgb,
        var(--lp-paid, #17a05d) 45%,
        transparent
      );
    }
  }
  &__mark {
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background: rgb(var(--v-theme-surface));
    box-shadow: inset 0 0 0 1.5px rgba(var(--v-theme-on-surface), 0.45);
    font-size: 12px;
    font-weight: 600;
    path {
      fill: none;
      stroke: #fff;
      stroke-width: 3;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .is-done > & {
      background: var(--lp-paid, #17a05d);
      box-shadow: none;
    }
  }
  &__step-content {
    min-width: 0;
    padding-top: 4px;
    h5 {
      font-size: 14.5px;
      font-weight: 600;
      line-height: 1.4;
      margin: 0 0 4px;
    }
    > p {
      font-size: 13.5px;
    }
  }
  &__endpoint label {
    font-size: 11px;
    color: var(--sd-modern-muted);
  }
  &__copy-row {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-block-start: 5px;
  }
  &__copy-row textarea {
    resize: none;
    flex: 1;
    min-width: 0;
    height: 39px;
    padding: 9px 10px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 8px;
    // The address is what people copy: bold and monospaced so it reads at a glance.
    color: rgb(var(--v-theme-on-surface));
    background: rgb(var(--v-theme-surface));
    font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
    font-size: 13px;
    font-weight: 700;
    line-height: 19px;
    white-space: pre;
    overflow: auto;
    &:focus-visible {
      outline: 2px solid rgb(var(--v-theme-primary));
      outline-offset: 2px;
    }
  }
  &__feedback {
    font-size: 11px;
    min-height: 18px;
    margin-block-start: 4px !important;
  }
  &__local-note {
    font-size: 11px;
  }
  &__unavailable {
    padding-block: 10px;
  }
  &__steps .sd-modern-button--inline {
    margin-block-start: 5px;
  }
  &__status {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 12px;
    margin-block-start: 8px;
  }
  &__status p {
    display: flex;
    align-items: flex-start;
    gap: 7px;
    font-size: 12.5px;
    i {
      flex: none;
      width: 8px;
      height: 8px;
      margin-top: 6px;
      border-radius: 50%;
      background: rgba(var(--v-theme-on-surface), 0.3);
    }
    &.is-on i {
      background: var(--lp-paid, #17a05d);
    }
  }
  &__offer {
    display: grid;
    grid-template-columns: 184px minmax(0, 1fr);
    align-items: center;
    gap: 24px;
    margin-block: 16px 20px;
    padding: 20px 22px;
    border-radius: 18px;
    border: 1px solid rgba(var(--sd-modern-illustration-accent-rgb), 0.16);
    background: linear-gradient(
      120deg,
      rgba(var(--sd-modern-illustration-accent-rgb), 0.07),
      rgba(var(--sd-modern-illustration-highlight-rgb), 0.05)
    );
  }
  &__offer-art {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 28px 34px;
    align-items: center;
  }
  &__mini-layout {
    position: relative;
    display: grid;
    gap: 6px;
    padding: 9px;
    border-radius: 14px;
    border: 1px solid var(--sd-modern-border);
    background: rgb(var(--v-theme-surface));
    box-shadow: 0 6px 18px rgba(var(--sd-modern-illustration-accent-rgb), 0.12);
  }
  &__mini-bar {
    display: flex;
    gap: 3px;
    i {
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: rgba(var(--v-theme-on-surface), 0.16);
    }
  }
  &__mini-hero {
    height: 28px;
    border-radius: 7px;
    background: linear-gradient(
      120deg,
      rgba(var(--sd-modern-illustration-accent-rgb), 0.6),
      rgba(var(--sd-modern-illustration-highlight-rgb), 0.5)
    );
  }
  &__mini-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 4px;
    i {
      height: 18px;
      border-radius: 4px;
      background: rgba(var(--sd-modern-illustration-accent-rgb), 0.13);
    }
  }
  &__mini-badge {
    position: absolute;
    inset-block-start: -10px;
    inset-inline-end: -10px;
    padding: 1px 8px;
    border-radius: 999px;
    font-size: 10px;
    font-weight: 600;
    line-height: 17px;
    color: #fff;
    background: rgb(var(--sd-modern-illustration-highlight-rgb));
  }
  &__fan {
    width: 100%;
    height: 94px;
    path {
      stroke: rgba(var(--sd-modern-illustration-accent-rgb), 0.5);
      stroke-width: 1.6;
      stroke-linecap: round;
      vector-effect: non-scaling-stroke;
    }
  }
  &__mini-stores {
    display: grid;
    gap: 8px;
    span {
      display: grid;
      place-items: center;
      height: 26px;
      border-radius: 9px;
      border: 1px solid var(--sd-modern-border);
      background: rgb(var(--v-theme-surface));
      color: rgb(var(--sd-modern-illustration-accent-rgb));
    }
    svg {
      width: 16px;
      height: 16px;
    }
  }
  &__offer-copy {
    min-width: 0;
    p {
      color: var(--sd-modern-muted);
    }
    h6 {
      font: inherit;
      font-size: 17px;
      font-weight: 600;
      line-height: 1.4;
      margin: 4px 0;
    }
  }
  &__offer-eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    font-weight: 600;
    color: rgb(var(--sd-modern-illustration-accent-rgb));
    .v-icon {
      color: rgb(var(--sd-modern-illustration-highlight-rgb));
    }
  }
  &__offer-facts {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 18px;
    margin: 12px 0 0;
    padding: 0;
    list-style: none;
    li {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      font-weight: 500;
    }
    .v-icon {
      color: rgb(var(--sd-modern-illustration-accent-rgb));
    }
  }
  &__offer-copy &__offer-more {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px 12px;
    margin-block-start: 14px;
    padding-block-start: 12px;
    border-block-start: 1px dashed
      rgba(var(--sd-modern-illustration-accent-rgb), 0.24);
    font-size: 12px;
    color: inherit;
  }
  &__link {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    min-height: 32px;
    color: rgb(var(--v-theme-primary));
    font-weight: 500;
    text-decoration: none;
    border-radius: 6px;
    &:hover {
      opacity: 0.8;
    }
    &:focus-visible {
      outline: 2px solid rgb(var(--v-theme-primary));
      outline-offset: 2px;
    }
  }
  &__step-content > &__prompt-label {
    margin-block-start: 4px;
    font-size: 11px;
  }
  &__step-content > &__prompt {
    margin-block-start: 5px;
    padding: 14px 16px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 12px;
    color: rgb(var(--v-theme-on-surface));
    background: rgb(var(--v-theme-surface));
    font-size: 12.5px;
    line-height: 1.75;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    user-select: text;
  }
  &__prompt-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 20px;
    margin-block-start: 12px;
  }
  @media (max-width: 700px) {
    &__offer {
      grid-template-columns: 1fr;
      gap: 18px;
      padding: 18px;
    }
    &__offer-art {
      width: 100%;
      max-width: 240px;
      justify-self: center;
    }
    &__link {
      min-height: 44px;
    }
    &__point {
      grid-template-columns: 28px minmax(0, 1fr);
      column-gap: 14px;
    }
    &__copy-row {
      flex-wrap: wrap;
      // The bold address wraps instead of hiding behind a scroll bar.
      textarea {
        flex-basis: 100%;
        height: 58px;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
        @supports (field-sizing: content) {
          height: auto;
          min-height: 39px;
          field-sizing: content;
        }
      }
    }
    &__providers button {
      min-height: 44px;
    }
  }
}
// The fan starts at the layout, which sits on the right in RTL.
.v-locale--is-rtl .s-onboarding-ai__fan {
  transform: scaleX(-1);
}
// Pre-inverted art palette: the inverted dark window then shows the same violet/rose.
.smart-invert .s-onboarding-ai .sd-modern-illustration {
  --sd-modern-illustration-accent-rgb: 108, 189, 62;
  --sd-modern-illustration-highlight-rgb: 19, 154, 123;
}
// Keep link blue inside the dashboard's inverted dark window.
.smart-invert .s-onboarding-ai__link {
  filter: invert(1);
  color: color-mix(
    in srgb,
    rgb(var(--v-theme-primary)) 70%,
    rgb(var(--v-theme-surface))
  );
}
</style>
