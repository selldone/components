<!--
  - Copyright (c) 2026. Selldone® Business OS™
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

<!-- Decision section of the request review: state, the two choices and what each one does. -->
<template>
  <div class="b-request-decision">
    <p v-if="readOnly" class="b-request-decision__notice -plain">
      <v-icon size="16" aria-hidden="true">lock_outline</v-icon>
      <span
        ><strong>{{ t("view_only_title") }}</strong> {{ t("view_only") }}</span
      >
    </p>

    <!-- ―――――――――― Current state ―――――――――― -->
    <p class="b-request-decision__notice">
      <v-icon size="16" aria-hidden="true">{{
        status === "pending" ? "hourglass_empty" : "history"
      }}</v-icon>
      <span v-if="status === 'pending'"
        ><strong>{{ t("pending_title") }}</strong>
        {{ t("pending", { sent: sentText }) }}</span
      >
      <span v-else
        ><strong>{{ decidedTitle }}</strong
        ><template v-if="status === 'accepted' && request.vendor">
          {{
            t("is_vendor", { name: request.vendor.name, id: request.vendor.id })
          }}</template
        ><br /><span class="b-request-decision__muted">{{
          t("change_note")
        }}</span></span
      >
    </p>

    <!-- ―――――――――― Choices ―――――――――― -->
    <div
      class="b-request-decision__choices"
      role="radiogroup"
      :aria-label="t('choices')"
    >
      <label
        v-for="kind in ['accept', 'reject']"
        :key="kind"
        class="b-request-decision__choice"
        :class="[
          `-${kind}`,
          { '-on': choice === kind, '-disabled': readOnly || busy },
        ]"
      >
        <input
          type="radio"
          class="b-request-decision__radio"
          :name="radioName"
          :value="kind"
          :checked="choice === kind"
          :disabled="readOnly || busy"
          @change="$emit('update:choice', kind)"
        />
        <span class="b-request-decision__dot" aria-hidden="true"></span>
        <span class="b-request-decision__choice-text">
          <span class="b-request-decision__choice-title"
            ><v-icon size="17" aria-hidden="true">{{
              kind === "accept" ? "check_circle_outline" : "highlight_off"
            }}</v-icon
            >{{ t(`${kind}.title`)
            }}<span
              v-if="currentChoice === kind"
              class="b-request-decision__tag"
              >{{ t("current") }}</span
            ></span
          >
          <span class="b-request-decision__choice-sub">{{
            choiceText(kind)
          }}</span>
        </span>
      </label>
    </div>

    <!-- ―――――――――― 🛒 Accept: a new vendor ―――――――――― -->
    <section
      v-if="!readOnly && choice === 'accept' && !request.vendor"
      class="b-request-decision__box"
    >
      <h3>{{ t("accept.what") }}</h3>
      <div
        class="b-request-decision__flow"
        role="img"
        :aria-label="t('flow.label')"
      >
        <template v-for="(node, index) in flow" :key="node.key">
          <svg
            v-if="index"
            class="b-request-decision__arrow"
            aria-hidden="true"
            width="40"
            height="12"
            viewBox="0 0 40 12"
          >
            <path d="M2 6h33" stroke="currentColor" stroke-width="1.6" />
            <path
              d="m31 1.5 5 4.5-5 4.5"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <div
            class="b-request-decision__node"
            :class="{ '-you': node.key === 'you' }"
          >
            <div class="b-request-decision__node-title">
              <v-icon size="16" aria-hidden="true">{{ node.icon }}</v-icon>{{
                t(`flow.${node.key}`)
              }}
            </div>
            <div class="b-request-decision__node-sub">
              <bdi>{{ node.sub }}</bdi>
            </div>
            <div class="b-request-decision__node-foot">
              {{ t(`flow.${node.key}_foot`) }}
            </div>
          </div>
        </template>
      </div>
      <div class="b-request-decision__columns">
        <div>
          <p class="b-request-decision__caption">{{ t("accept.done") }}</p>
          <ul>
            <li>
              <v-icon size="16" class="-green" aria-hidden="true">check</v-icon>
              <i18n-t :keypath="`${PREFIX}.accept.named`" tag="span"
                ><template #name
                  ><strong>{{ companyName }}</strong></template
                ></i18n-t
              >
            </li>
            <li>
              <v-icon size="16" class="-green" aria-hidden="true">check</v-icon>
              <i18n-t :keypath="`${PREFIX}.accept.owner`" tag="span"
                ><template #name>{{ applicantName }}</template
                ><template #email
                  ><bdi class="b-request-decision__muted">{{
                    request.user?.email || ""
                  }}</bdi></template
                ></i18n-t
              >
            </li>
            <li>
              <v-icon size="16" class="-green" aria-hidden="true">check</v-icon>
              <span>{{ t("accept.details") }}</span>
            </li>
            <li>
              <v-icon size="16" class="-green" aria-hidden="true">check</v-icon>
              <span>{{
                t("accept.files", { count: $n(fileCount) }, fileCount)
              }}</span>
            </li>
          </ul>
        </div>
        <div>
          <p class="b-request-decision__caption">{{ t("accept.not_done") }}</p>
          <ul>
            <li>
              <i class="b-request-decision__bullet" aria-hidden="true"></i>
              <i18n-t :keypath="`${PREFIX}.accept.no_plan`" tag="span"
                ><template #vendors
                  ><router-link
                    :to="{ name: 'BPageMarketplaceVendors' }"
                    target="_blank"
                    rel="noopener noreferrer"
                    >{{ t("accept.vendors") }}</router-link
                  ></template
                ></i18n-t
              >
            </li>
            <li v-if="missingNames">
              <i class="b-request-decision__bullet" aria-hidden="true"></i>
              <span>{{ t("accept.no_files", { names: missingNames }) }}</span>
            </li>
            <li>
              <i class="b-request-decision__bullet" aria-hidden="true"></i>
              <span>{{ t("accept.no_email") }}</span>
            </li>
            <li>
              <i class="b-request-decision__bullet" aria-hidden="true"></i>
              <span>{{ t("accept.limit") }}</span>
            </li>
          </ul>
        </div>
      </div>
    </section>

    <!-- ―――――――――― Accept: the applicant is already a vendor ―――――――――― -->
    <section
      v-else-if="!readOnly && choice === 'accept'"
      class="b-request-decision__box"
    >
      <h3>{{ t("accept.what") }}</h3>
      <div class="b-request-decision__columns">
        <div>
          <p class="b-request-decision__caption">{{ t("changes") }}</p>
          <ul>
            <li>
              <v-icon size="16" class="-green" aria-hidden="true">check</v-icon>
              <i18n-t :keypath="`${PREFIX}.accept.shows`" tag="span"
                ><template #state
                  ><strong>{{ t("accept.today") }}</strong></template
                ></i18n-t
              >
            </li>
            <li v-if="request.rejected_at">
              <v-icon size="16" class="-muted" aria-hidden="true"
                >history</v-icon
              >
              <span>{{ t("accept.replaced", { date: decidedDate }) }}</span>
            </li>
          </ul>
        </div>
        <div>
          <p class="b-request-decision__caption">{{ t("stays") }}</p>
          <ul>
            <li>
              <v-icon size="16" class="-green" aria-hidden="true">check</v-icon>
              <span>{{
                t("accept.existing", { name: request.vendor.name })
              }}</span>
            </li>
            <li>
              <v-icon size="16" class="-green" aria-hidden="true">check</v-icon>
              <span>{{ t("no_email") }}</span>
            </li>
          </ul>
        </div>
      </div>
    </section>

    <!-- ―――――――――― Reject ―――――――――― -->
    <template v-else-if="!readOnly && choice === 'reject'">
      <section class="b-request-decision__box">
        <h3>{{ t("reject.what") }}</h3>
        <div class="b-request-decision__columns">
          <div>
            <p class="b-request-decision__caption">{{ t("changes") }}</p>
            <ul>
              <li>
                <v-icon size="16" class="-red" aria-hidden="true"
                  >highlight_off</v-icon
                >
                <i18n-t :keypath="`${PREFIX}.reject.shows`" tag="span"
                  ><template #state
                    ><strong>{{ t("reject.today") }}</strong></template
                  ></i18n-t
                >
              </li>
              <li v-if="request.accepted_at">
                <v-icon size="16" class="-muted" aria-hidden="true"
                  >history</v-icon
                >
                <span>{{ t("reject.replaced", { date: decidedDate }) }}</span>
              </li>
            </ul>
          </div>
          <div>
            <p class="b-request-decision__caption">{{ t("stays") }}</p>
            <ul>
              <li>
                <v-icon size="16" class="-green" aria-hidden="true"
                  >check</v-icon
                >
                <span v-if="request.vendor"
                  ><bdi>{{ request.vendor.name }}</bdi>
                  {{ t("reject.stays_vendor") }}</span
                >
                <span v-else>{{ t("reject.no_vendor") }}</span>
              </li>
              <li>
                <v-icon size="16" class="-green" aria-hidden="true"
                  >check</v-icon
                >
                <span>{{ t("no_email") }}</span>
              </li>
            </ul>
          </div>
        </div>
      </section>
      <div v-if="request.vendor" class="b-request-decision__notice -stop">
        <v-icon size="16" aria-hidden="true">power_settings_new</v-icon>
        <div>
          <strong>{{ t("reject.stop_title") }}</strong> {{ t("reject.stop") }}
          <div>
            <v-btn
              class="sd-modern-button sd-modern-button--small"
              variant="outlined"
              prepend-icon="storefront"
              append-icon="north_east"
              :href="vendorUrl"
              target="_blank"
              rel="noopener noreferrer"
              >{{ t("open_vendor") }}</v-btn
            >
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script lang="ts">
import { ShopURLs } from "@selldone/core-js/helper";
import { requestStatus, inSentence, when } from "./vendorRequests";

const PREFIX = "marketplace_requests_list.review.decision";
let uid = 0;

export default {
  name: "BVendorRequestDecision",
  props: {
    shop: { type: Object, required: true },
    request: { type: Object, required: true },
    choice: { type: String, default: null },
    readOnly: { type: Boolean, default: false },
    busy: { type: Boolean, default: false },
    /** documentProgress(...) of vendorRequests.ts. */
    progress: { type: Object, required: true },
    companyName: { type: String, required: true },
    applicantName: { type: String, required: true },
    /** "Sent today, 9:12" */
    sentText: { type: String, default: "" },
    vendorUrl: { type: String, default: null },
  },
  emits: ["update:choice"],
  data: () => ({ PREFIX, radioName: `b-request-decision-${++uid}` }),
  computed: {
    status() {
      return requestStatus(this.request);
    },
    currentChoice() {
      return { accepted: "accept", rejected: "reject" }[this.status] || null;
    },
    decidedDate() {
      const value = this.request.accepted_at || this.request.rejected_at;
      return value ? when(value, this.$i18n?.locale).date : "";
    },
    decidedTitle() {
      const day = when(
        this.request.accepted_at || this.request.rejected_at,
        this.$i18n?.locale,
      );
      return this.t(
        `decided.${this.status}.${day.kind === "date" ? "date" : day.kind}`,
        day,
      );
    },
    /** Every attachment is copied to a new vendor (the backend copies them all). */
    fileCount() {
      return (this.request.attachments || []).length;
    },
    missingNames() {
      const names = this.progress.missing.map((doc) =>
        inSentence(
          doc.title || this.$t(`marketplace_requests_list.types.${doc.type}`),
        ),
      );
      return names.length ? names.join(this.t("or")) : "";
    },
    panelHost() {
      try {
        const url = new URL(ShopURLs.MainShopUrl(this.shop));
        return `${url.host}${url.pathname.replace(/\/$/, "")}/vendors`;
      } catch (e) {
        return "/vendors";
      }
    },
    flow() {
      return [
        { key: "applicant", icon: "person_outline", sub: this.applicantName },
        { key: "you", icon: "check", sub: this.t("flow.you_sub") },
        { key: "vendor", icon: "storefront", sub: this.companyName },
        { key: "panel", icon: "space_dashboard", sub: this.panelHost },
      ];
    },
  },
  methods: {
    t(key: string, values: Record<string, unknown> = {}, plural?: number) {
      return plural === undefined
        ? this.$t(`${PREFIX}.${key}`, values)
        : this.$t(`${PREFIX}.${key}`, values, plural);
    },
    choiceText(kind: string) {
      const vendor = !!this.request.vendor;
      if (kind === "accept") {
        if (vendor) return this.t("accept.text_vendor");
        return this.t(this.readOnly ? "accept.text_would" : "accept.text", {
          name: this.companyName,
        });
      }
      if (this.readOnly) return this.t("reject.text_would");
      return this.t(vendor ? "reject.text_vendor" : "reject.text");
    },
  },
};
</script>

<style lang="scss" scoped>
.b-request-decision {
  &__notice {
    display: flex;
    gap: 10px;
    margin: 0 0 14px;
    padding: 12px 14px;
    border-radius: 12px;
    background: var(--sd-modern-inset);
    color: rgb(var(--v-theme-on-surface));
    font-size: 12px;
    line-height: 18px;
    > .v-icon {
      flex: none;
      margin-block-start: 1px;
      color: var(--sd-modern-muted);
    }
    strong {
      font-weight: 600;
    }
    &.-plain {
      border: 1px solid var(--sd-modern-border);
      background: rgb(var(--v-theme-surface));
    }
    &.-stop {
      margin: 14px 0 0;
      .v-btn {
        margin-block-start: 8px;
      }
    }
  }
  &__muted {
    color: var(--sd-modern-muted);
  }

  // ― Choices: two radio cards.
  &__choices {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }
  &__choice {
    position: relative;
    display: flex;
    flex: 1 1 280px;
    gap: 12px;
    box-sizing: border-box;
    padding: 16px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 14px;
    background: rgb(var(--v-theme-surface));
    cursor: pointer;
    &.-disabled {
      cursor: default;
    }
    &.-disabled:not(.-on) {
      opacity: 0.55;
    }
    &.-accept.-on {
      border-color: rgba(0, 97, 224, 0.55);
      background: rgba(0, 97, 224, 0.045);
    }
    &.-reject.-on {
      border-color: rgba(194, 51, 58, 0.5);
      background: rgba(194, 51, 58, 0.035);
    }
    &:has(:focus-visible) {
      outline: 2px solid rgba(var(--v-theme-on-surface), 0.55);
      outline-offset: 2px;
    }
  }
  &__radio {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
    pointer-events: none;
  }
  &__dot {
    flex: none;
    box-sizing: border-box;
    width: 18px;
    height: 18px;
    margin-block-start: 2px;
    border: 1.5px solid rgba(var(--v-theme-on-surface), 0.35);
    border-radius: 50%;
    background: rgb(var(--v-theme-surface));
    .-accept.-on & {
      border: 5px solid #0061e0;
    }
    .-reject.-on & {
      border: 5px solid #c2333a;
    }
  }
  &__choice-text {
    min-width: 0;
  }
  &__choice-title {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    font-size: 14px;
    font-weight: 600;
    line-height: 21px;
    .-accept & > .v-icon {
      color: #2e9e5b;
    }
    .-reject & > .v-icon {
      color: #c2333a;
    }
  }
  &__tag {
    padding: 1px 6px;
    border-radius: 6px;
    background: var(--sd-modern-inset);
    color: var(--sd-modern-muted);
    font-size: 11px;
    font-weight: 400;
    line-height: 16.5px;
    white-space: nowrap;
  }
  &__choice-sub {
    display: block;
    margin-block-start: 3px;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 18px;
  }

  // ― What happens
  &__box {
    margin-block-start: 14px;
    padding: 6px 22px 10px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 18px;
    background: rgb(var(--v-theme-surface));
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.025);
    h3 {
      margin: 0;
      padding: 14px 0 12px;
      font-family: inherit;
      font-size: 15px;
      font-weight: 600;
      line-height: 22px;
    }
  }
  &__flow {
    display: flex;
    gap: 6px;
    padding: 16px;
    border-radius: 14px;
    background: var(--sd-modern-canvas, #f5f5f5);
  }
  &__arrow {
    flex: none;
    align-self: center;
    color: #8a8a90;
  }
  &__node {
    flex: 1 1 0;
    box-sizing: border-box;
    min-width: 0;
    padding: 12px 12px 11px;
    border: 1px solid rgba(var(--v-theme-on-surface), 0.16);
    border-radius: 12px;
    background: rgb(var(--v-theme-surface));
    &.-you {
      border: 1.5px solid #0061e0;
      .b-request-decision__node-title {
        color: #0061e0;
      }
    }
  }
  &__node-title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    font-weight: 600;
    line-height: 18px;
  }
  &__node-sub {
    margin-block-start: 4px;
    overflow: hidden;
    font-size: 12px;
    line-height: 17px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__node-foot {
    margin-block-start: 2px;
    color: var(--sd-modern-muted);
    font-size: 11px;
    line-height: 16px;
  }
  &__columns {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 4px 28px;
    padding: 14px 0 8px;
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: flex;
      gap: 10px;
      padding: 6px 0;
      font-size: 13px;
      line-height: 20px;
      > .v-icon {
        flex: none;
        margin-block-start: 2px;
        &.-green {
          color: #2e9e5b;
        }
        &.-red {
          color: #c2333a;
        }
        &.-muted {
          color: var(--sd-modern-muted);
        }
      }
      strong {
        font-weight: 600;
      }
    }
  }
  &__caption {
    margin: 0;
    padding-block-end: 4px;
    color: var(--sd-modern-muted);
    font-size: 10px;
    letter-spacing: 0.65px;
    line-height: 15px;
    text-transform: uppercase;
  }
  &__bullet {
    flex: none;
    display: inline-flex;
    justify-content: center;
    width: 16px;
    padding-block-start: 7px;
    &::before {
      content: "";
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: rgba(var(--v-theme-on-surface), 0.35);
    }
  }
}

@media (max-width: 720px) {
  .b-request-decision {
    &__box {
      padding: 4px 16px 8px;
    }
    &__flow {
      flex-direction: column;
    }
    &__arrow {
      transform: rotate(90deg);
    }
    &__columns {
      grid-template-columns: minmax(0, 1fr);
    }
  }
}
</style>
