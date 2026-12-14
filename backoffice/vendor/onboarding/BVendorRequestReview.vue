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

<!-- Fullscreen review of one vendor request: section rail, one section at a time, pinned footer. -->
<template>
  <v-card class="b-request-review text-start" :aria-label="t('title')">
    <!-- ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ Header ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ -->
    <header class="b-request-review__head">
      <span class="b-request-review__mark" aria-hidden="true"
        ><v-icon size="21">storefront</v-icon></span
      >
      <div class="b-request-review__heading">
        <h1 dir="auto">{{ companyName }}</h1>
        <div class="b-request-review__meta">
          <span>{{ t("title") }}</span>
          <bdi>#{{ request.id }}</bdi>
          <span class="b-request-review__status"
            ><i
              class="sd-modern-status__dot"
              :class="`sd-modern-status__dot--${STATUS_DOTS[status]}`"
              aria-hidden="true"
            ></i
            >{{ statusText }}</span
          >
          <span v-if="request.created_at">{{ sentText }}</span>
          <a
            v-if="vendorTag"
            class="b-request-review__tag"
            :href="vendorUrl"
            target="_blank"
            rel="noopener noreferrer"
            ><v-icon size="12" aria-hidden="true">{{ vendorTag.icon }}</v-icon
            >{{ vendorTag.label
            }}<v-tooltip
              activator="parent"
              location="top"
              max-width="300"
              content-class="sd-modern-tooltip text-start"
              open-on-focus
              >{{ vendorTag.help }}</v-tooltip
            ></a
          >
        </div>
      </div>
      <v-btn
        class="sd-modern-icon-button b-request-review__close"
        icon
        variant="text"
        :disabled="busy !== null"
        :aria-label="t('close')"
        @click="close"
        ><v-icon aria-hidden="true">close</v-icon
        ><v-tooltip
          activator="parent"
          location="top"
          content-class="sd-modern-tooltip text-start"
          open-on-focus
          >{{ t("close") }}</v-tooltip
        ></v-btn
      >
    </header>

    <div ref="scroll" class="b-request-review__scroll">
      <div class="b-request-review__body">
        <!-- ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ Section rail ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ -->
        <aside class="b-request-review__aside">
          <p class="b-request-review__eyebrow">{{ t("application") }}</p>
          <div class="b-request-review__select">
            <label :for="selectId">{{ t("section") }}</label>
            <select
              :id="selectId"
              :value="step"
              @change="go($event.target.value)"
            >
              <option
                v-for="item in sections"
                :key="item.key"
                :value="item.key"
              >
                {{ t(`sections.${item.key}`) }}
              </option>
            </select>
          </div>
          <nav
            class="sd-modern-section-nav b-request-review__rail"
            :aria-label="t('sections_label')"
          >
            <button
              v-for="item in sections"
              :key="item.key"
              type="button"
              class="sd-modern-section-nav__item"
              :aria-current="step === item.key ? 'location' : undefined"
              @click="go(item.key)"
            >
              <v-icon size="18" aria-hidden="true">{{ item.icon }}</v-icon>
              <span class="b-request-review__rail-label">{{
                t(`sections.${item.key}`)
              }}</span>
              <span v-if="item.badge" class="b-request-review__rail-badge">{{
                item.badge
              }}</span>
              <i
                v-if="item.dot"
                class="sd-modern-status__dot b-request-review__rail-dot"
                :class="`sd-modern-status__dot--${item.dot}`"
                aria-hidden="true"
              ></i>
            </button>
          </nav>

          <dl class="b-request-review__summary">
            <div>
              <dt>{{ t("summary.applicant") }}</dt>
              <dd class="b-request-review__applicant">
                <b-vendor-request-avatar
                  :user-id="request.user_id"
                  :name="applicantName"
                  :size="22"
                /><span>
                  <span class="b-request-review__name" dir="auto">{{
                    applicantName
                  }}</span>
                  <bdi
                    v-if="request.user?.email"
                    class="b-request-review__email"
                    >{{ request.user.email }}</bdi
                  >
                </span>
              </dd>
            </div>
            <div>
              <dt>{{ t("summary.status") }}</dt>
              <dd class="b-request-review__status">
                <i
                  class="sd-modern-status__dot"
                  :class="`sd-modern-status__dot--${STATUS_DOTS[status]}`"
                  aria-hidden="true"
                ></i
                >{{ statusText }}
              </dd>
            </div>
            <div v-if="request.created_at">
              <dt>{{ t("summary.sent") }}</dt>
              <dd>{{ sentValue }}</dd>
            </div>
            <div v-if="progress.total">
              <dt>{{ t("summary.files") }}</dt>
              <dd class="b-request-review__files">
                <b-vendor-request-docs-bar :progress="progress" :width="14" />{{
                  t("of", {
                    present: $n(progress.present),
                    total: $n(progress.total),
                  })
                }}
              </dd>
            </div>
          </dl>
        </aside>

        <!-- ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ Section ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ -->
        <main
          class="b-request-review__main"
          :aria-label="t(`sections.${step}`)"
        >
          <div class="b-request-review__section-head">
            <div>
              <h2>{{ t(`sections.${step}`) }}</h2>
              <p>{{ t(`${step}.sub`) }}</p>
            </div>
            <router-link
              v-if="step === 'documents'"
              class="b-request-review__end-link"
              :to="{
                name: 'BPageMarketplaceSetting',
                query: { section: 'documents' },
              }"
              target="_blank"
              rel="noopener noreferrer"
              >{{ t("documents.required")
              }}<v-icon size="14" aria-hidden="true"
                >north_east</v-icon
              ></router-link
            >
          </div>

          <!-- ―――――――――― Company, Person, Merchandise, Payout ―――――――――― -->
          <template v-if="facts">
            <section class="b-request-review__box">
              <dl class="b-request-review__facts">
                <div
                  v-for="fact in facts"
                  :key="fact.key"
                  :class="{ 'b-request-review__fact--full': fact.full }"
                >
                  <dt>{{ t(`fields.${fact.key}`) }}</dt>
                  <dd>
                    <template v-if="fact.value">
                      <a
                        v-if="fact.link"
                        :href="fact.link"
                        target="_blank"
                        rel="noopener noreferrer"
                        ><bdi>{{ fact.value }}</bdi></a
                      >
                      <span
                        v-else-if="fact.country"
                        class="b-request-review__country"
                        ><flag :iso="fact.value" :squared="false" />{{
                          getCountryName(fact.value) || fact.value
                        }}</span
                      >
                      <span v-else :dir="fact.ltr ? 'ltr' : 'auto'">{{
                        fact.value
                      }}</span>
                      <v-btn
                        v-if="fact.copy"
                        v-copy="fact.value"
                        class="sd-modern-icon-button b-request-review__copy"
                        icon
                        variant="text"
                        :aria-label="
                          t('copy', { label: t(`fields.${fact.key}`) })
                        "
                        ><v-icon size="14" aria-hidden="true"
                          >content_copy</v-icon
                        ></v-btn
                      >
                    </template>
                    <span v-else class="b-request-review__muted">{{
                      t("not_provided")
                    }}</span>
                  </dd>
                </div>
              </dl>
            </section>
            <p class="b-request-review__note">
              <v-icon size="15" aria-hidden="true">info_outline</v-icon
              >{{ t(`${step}.note`) }}
            </p>
          </template>

          <!-- ―――――――――― Documents ―――――――――― -->
          <template v-else-if="step === 'documents'">
            <section class="b-request-review__box">
              <div class="b-request-review__checklist-head">
                <span>{{ t("documents.caption") }}</span>
                <span
                  v-if="progress.total"
                  class="b-request-review__checklist-count"
                  ><b-vendor-request-docs-bar
                    :progress="progress"
                    :width="18"
                  /><i18n-t :keypath="`${PREFIX}.documents.count`" tag="span"
                    ><template #count
                      ><strong>{{
                        t("of", {
                          present: $n(progress.present),
                          total: $n(progress.total),
                        })
                      }}</strong></template
                    ></i18n-t
                  ></span
                >
              </div>
              <p v-if="!checklist.rows.length" class="b-request-review__none">
                {{ t("documents.none") }}
              </p>
              <ul class="b-request-review__checklist">
                <li v-for="(row, index) in checklist.rows" :key="index">
                  <span class="b-request-review__doc-icon" aria-hidden="true"
                    ><v-icon size="19">{{
                      typeOf(row.doc)?.icon || "description"
                    }}</v-icon></span
                  >
                  <div class="b-request-review__doc">
                    <div class="b-request-review__doc-title">
                      <span dir="auto">{{ documentTitle(row.doc) }}</span><span
                        v-if="row.doc.title"
                        class="b-request-review__doc-type"
                        >{{ typeLabel(row.doc) }}</span
                      >
                    </div>
                    <div
                      v-if="row.doc.guide"
                      class="b-request-review__doc-guide"
                      v-html="
                        isUpload(row.doc)
                          ? smartConvert(row.doc.guide)
                          : row.doc.guide
                      "
                    ></div>
                    <div
                      v-else-if="typeOf(row.doc)?.description"
                      class="b-request-review__doc-guide"
                    >
                      {{ $t(typeOf(row.doc).description) }}
                    </div>
                  </div>
                  <div class="b-request-review__doc-state">
                    <template v-if="row.doc.type === 'Link'">
                      <span class="b-request-review__doc-note">{{
                        t("documents.link_note")
                      }}</span>
                      <v-btn
                        class="sd-modern-button sd-modern-button--small"
                        variant="outlined"
                        append-icon="north_east"
                        :href="row.doc.link"
                        :disabled="!row.doc.link"
                        target="_blank"
                        rel="noopener noreferrer"
                        >{{ t("documents.open_link") }}</v-btn
                      >
                    </template>
                    <template v-else-if="row.doc.type === 'Embed'">
                      <span class="b-request-review__doc-note">{{
                        t("documents.form_note")
                      }}</span>
                      <v-btn
                        class="sd-modern-button sd-modern-button--small"
                        variant="outlined"
                        append-icon="open_in_full"
                        :disabled="!row.doc.code"
                        @click="showEmbed(row.doc)"
                        >{{ t("documents.open_form") }}</v-btn
                      >
                    </template>
                    <span
                      v-else-if="!row.files.length"
                      class="b-request-review__missing"
                      ><i
                        class="sd-modern-status__dot sd-modern-status__dot--warning"
                        aria-hidden="true"
                      ></i
                      >{{ t("documents.not_submitted") }}</span
                    >
                    <div v-else class="b-request-review__files-list">
                      <div
                        v-for="file in row.files"
                        :key="file.id"
                        class="b-request-review__file"
                      >
                        <v-icon
                          size="17"
                          class="b-request-review__tick"
                          aria-hidden="true"
                          >check</v-icon
                        >
                        <span class="b-request-review__file-text">
                          <bdi class="b-request-review__file-name">{{
                            file.name
                          }}</bdi>
                          <span class="b-request-review__file-meta">{{
                            fileMeta(file)
                          }}</span>
                          <span
                            v-if="file.note"
                            class="b-request-review__file-meta"
                            dir="auto"
                            >{{ file.note }}</span
                          >
                        </span>
                        <v-btn
                          class="sd-modern-icon-button"
                          icon
                          variant="text"
                          :href="downloadLink(file)"
                          target="_blank"
                          rel="noopener noreferrer"
                          :aria-label="
                            t('documents.download', {
                              name: documentTitle(row.doc),
                            })
                          "
                          ><v-icon aria-hidden="true">download</v-icon
                          ><v-tooltip
                            activator="parent"
                            location="top"
                            content-class="sd-modern-tooltip text-start"
                            open-on-focus
                            >{{
                              t("documents.download", {
                                name: documentTitle(row.doc),
                              })
                            }}</v-tooltip
                          ></v-btn
                        >
                      </div>
                    </div>
                  </div>
                </li>
              </ul>

              <!-- Files of a type the marketplace no longer asks for. -->
              <template v-if="checklist.others.length">
                <div
                  class="b-request-review__checklist-head b-request-review__others"
                >
                  <span>{{ t("documents.others") }}</span>
                </div>
                <ul class="b-request-review__checklist">
                  <li v-for="file in checklist.others" :key="file.id">
                    <span class="b-request-review__doc-icon" aria-hidden="true"
                      ><v-icon size="19">{{
                        typeOf(file)?.icon || "description"
                      }}</v-icon></span
                    >
                    <div class="b-request-review__doc">
                      <div class="b-request-review__doc-title">
                        {{ typeLabel(file) }}
                      </div>
                    </div>
                    <div class="b-request-review__doc-state">
                      <div class="b-request-review__file">
                        <v-icon
                          size="17"
                          class="b-request-review__tick"
                          aria-hidden="true"
                          >check</v-icon
                        >
                        <span class="b-request-review__file-text">
                          <bdi class="b-request-review__file-name">{{
                            file.name
                          }}</bdi>
                          <span class="b-request-review__file-meta">{{
                            fileMeta(file)
                          }}</span>
                        </span>
                        <v-btn
                          class="sd-modern-icon-button"
                          icon
                          variant="text"
                          :href="downloadLink(file)"
                          target="_blank"
                          rel="noopener noreferrer"
                          :aria-label="
                            t('documents.download', {
                              name: file.name || typeLabel(file),
                            })
                          "
                          ><v-icon aria-hidden="true">download</v-icon></v-btn
                        >
                      </div>
                    </div>
                  </li>
                </ul>
              </template>
            </section>
            <p class="b-request-review__notice">
              <v-icon size="16" aria-hidden="true">info_outline</v-icon>
              <span
                ><strong>{{ t("documents.notice_title") }}</strong>
                <i18n-t :keypath="`${PREFIX}.documents.notice`" tag="span"
                  ><template #others
                    ><em>{{ t("documents.others") }}</em></template
                  ></i18n-t
                ></span
              >
            </p>
          </template>

          <!-- ―――――――――― Decision ―――――――――― -->
          <b-vendor-request-decision
            v-else
            v-model:choice="choice"
            :shop="shop"
            :request="request"
            :read-only="readOnly"
            :busy="busy !== null"
            :progress="progress"
            :company-name="companyName"
            :applicant-name="applicantName"
            :sent-text="sentText"
            :vendor-url="vendorUrl"
          />
        </main>
      </div>
    </div>

    <!-- ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ Footer ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ -->
    <footer class="b-request-review__foot">
      <span class="b-request-review__foot-note"
        ><v-icon size="15" aria-hidden="true">{{
          readOnly ? "lock_outline" : "info_outline"
        }}</v-icon
        >{{ t(readOnly ? "footer_locked" : "footer_info") }}</span
      >
      <v-btn
        class="sd-modern-button sd-modern-button--small"
        variant="outlined"
        :disabled="busy !== null"
        @click="close"
        >{{ t("close_button") }}</v-btn
      >
      <v-btn
        v-if="step !== 'decision'"
        class="sd-modern-button sd-modern-button--small sd-modern-button--primary"
        color="primary"
        variant="elevated"
        prepend-icon="assignment_turned_in"
        @click="go('decision')"
        >{{ t("to_decision") }}</v-btn
      >
      <v-btn
        v-else-if="readOnly"
        class="sd-modern-button sd-modern-button--small b-request-review__locked"
        variant="flat"
        prepend-icon="lock_outline"
        disabled
        >{{ t("sections.decision") }}</v-btn
      >
      <v-btn
        v-else-if="choice === 'reject'"
        class="sd-modern-button sd-modern-button--small b-request-review__reject"
        variant="outlined"
        prepend-icon="highlight_off"
        :loading="busy === 'reject'"
        :disabled="busy !== null"
        @click="decide(false)"
        >{{ t("reject_action") }}</v-btn
      >
      <v-btn
        v-else
        class="sd-modern-button sd-modern-button--small sd-modern-button--primary"
        color="primary"
        variant="elevated"
        prepend-icon="check_circle_outline"
        :loading="busy === 'accept'"
        :disabled="choice !== 'accept' || busy !== null"
        @click="decide(true)"
        >{{ t(request.vendor ? "accept_only" : "accept_action") }}</v-btn
      >
    </footer>

    <!-- ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ Embedded form of a requirement ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇ -->
    <v-dialog
      v-model="dialog_embed"
      fullscreen
      scrollable
      transition="dialog-bottom-transition"
    >
      <v-card v-if="selected_embed" class="text-start" color="#eee">
        <v-card-title class="d-flex align-center">
          <v-icon class="me-1">view_cozy</v-icon>
          {{ documentTitle(selected_embed) }}
        </v-card-title>
        <v-card-text>
          <v-container>
            <v-sheet
              v-dynamic-scripts="true"
              v-html="selected_embed.code"
              color="#fff"
              rounded="lg"
              class="overflow-hidden"
              min-height="20vh"
            ></v-sheet>
          </v-container>
        </v-card-text>
        <v-card-actions>
          <v-btn
            class="sd-modern-button"
            variant="outlined"
            @click="dialog_embed = false"
            >{{ t("close_button") }}</v-btn
          >
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-card>
</template>

<script lang="ts">
import { SmartConvertTextToHtml } from "@selldone/core-js/helper/html/HtmlHelper";
import VendorDocumentType from "@selldone/core-js/enums/vendor/VendorDocumentType";
import DynamicScriptDirective from "@selldone/components-vue/directives/script/DynamicScriptDirective.ts";
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import BVendorRequestDecision from "./BVendorRequestDecision.vue";
import BVendorRequestDocsBar from "./BVendorRequestDocsBar.vue";
import BVendorRequestAvatar from "./BVendorRequestAvatar.vue";
import {
  documentChecklist,
  documentProgress,
  fileExtension,
  filledCount,
  isUpload,
  PAYOUT_FIELDS,
  requestStatus,
  when,
} from "./vendorRequests";

const PREFIX = "marketplace_requests_list.review";
const STATUS_DOTS = {
  pending: "warning",
  accepted: "success",
  rejected: "error",
};
const SECTIONS = [
  "company",
  "person",
  "merchandise",
  "payout",
  "documents",
  "decision",
];
const ICONS = {
  company: "work_outline",
  person: "person_outline",
  merchandise: "inventory_2",
  payout: "account_balance",
  documents: "description",
  decision: "assignment_turned_in",
};
let uid = 0;

export default {
  name: "BVendorRequestReview",
  directives: { "dynamic-scripts": DynamicScriptDirective },
  components: {
    BVendorRequestDecision,
    BVendorRequestDocsBar,
    BVendorRequestAvatar,
  },
  props: {
    shop: { type: Object, required: true },
    modelValue: { type: Object, required: true },
    /** No Marketplace edit access: everything shows, nothing can be decided. */
    readOnly: { type: Boolean, default: false },
    /** Opening section: company, documents or decision (from the row menu). */
    section: { type: String, default: "company" },
    /** Preselected choice on Decision: accept or reject. Nothing changes until confirmed. */
    decision: { type: String, default: null },
  },
  /** updated(request, createdVendor): the merged request and the vendor the decision created. */
  emits: ["update", "updated", "close"],
  data() {
    return {
      PREFIX,
      STATUS_DOTS,
      selectId: `b-request-review-section-${++uid}`,
      step: SECTIONS.includes(this.section) ? this.section : "company",
      choice:
        this.readOnly || !["accept", "reject"].includes(this.decision)
          ? null
          : this.decision,
      busy: null, // "accept" or "reject" while the decision is sent.
      decisionId: 0,
      selected_embed: null,
      dialog_embed: false,
    };
  },
  computed: {
    request() {
      return this.modelValue || {};
    },
    company() {
      return this.request.company || {};
    },
    status() {
      return requestStatus(this.request);
    },
    /** Name a new vendor gets: the company, or the applicant (same as the backend). */
    companyName() {
      return (
        this.company.name || this.request.user?.name || `#${this.request.id}`
      );
    },
    applicantName() {
      return (
        this.request.user?.name ||
        this.request.personal?.name ||
        this.t("unknown")
      );
    },
    documents() {
      return this.shop.marketplace?.documents;
    },
    progress() {
      return documentProgress(this.documents, this.request.attachments);
    },
    checklist() {
      return documentChecklist(this.documents, this.request.attachments);
    },
    locale() {
      return this.$i18n?.locale;
    },
    statusText() {
      if (this.status === "pending")
        return this.$t("marketplace_requests_list.status.pending");
      const day = when(
        this.request.accepted_at || this.request.rejected_at,
        this.locale,
      );
      return this.$t(
        `marketplace_requests_list.dates.${this.status}.${day.kind}`,
        day,
      );
    },
    sentText() {
      if (!this.request.created_at) return "";
      const day = when(this.request.created_at, this.locale);
      // Once decided, the sent date is short: "Sent Dec 3".
      const group = this.status === "pending" ? "sent" : "sent_short";
      return this.$t(
        `marketplace_requests_list.dates.${group}.${day.kind}`,
        { ...day, days: this.$n(day.days) },
        day.days,
      );
    },
    sentValue() {
      const day = when(this.request.created_at, this.locale);
      return this.$t(
        `marketplace_requests_list.dates.sent_value.${day.kind}`,
        day,
      );
    },
    vendorUrl() {
      return this.request.vendor
        ? `/shuttle/vendors/${this.request.vendor.id}`
        : null;
    },
    vendorTag() {
      const vendor = this.request.vendor;
      if (!vendor || this.status !== "accepted") return null;
      const off = !vendor.enable;
      return {
        icon: off ? "block" : "storefront",
        label: this.$t(
          `marketplace_requests_list.row.${off ? "vendor_off" : "vendor"}`,
        ),
        help: this.$t(
          `marketplace_requests_list.row.${off ? "vendor_off_help" : "vendor_help"}`,
          {
            name: vendor.name,
          },
        ),
      };
    },
    sections() {
      const payout = filledCount(this.request.bank, PAYOUT_FIELDS);
      return SECTIONS.map((key) => ({
        key,
        icon: ICONS[key],
        badge:
          key === "merchandise" && !this.request.product?.description
            ? this.t("empty")
            : key === "payout"
              ? this.t("of", {
                  present: this.$n(payout),
                  total: this.$n(PAYOUT_FIELDS.length),
                })
              : key === "documents" && this.progress.total
                ? this.t("of", {
                    present: this.$n(this.progress.present),
                    total: this.$n(this.progress.total),
                  })
                : null,
        dot:
          key === "documents" && this.progress.total
            ? this.progress.missing.length
              ? "warning"
              : "success"
            : key === "decision"
              ? STATUS_DOTS[this.status]
              : null,
      }));
    },
    /** Read-only values of the four detail sections; null on Documents and Decision. */
    facts() {
      const company = this.company;
      const personal = this.request.personal || {};
      const bank = this.request.bank || {};
      const user = this.request.user;
      if (this.step === "company")
        return [
          { key: "company_name", value: company.name },
          {
            key: "website",
            value: company.web,
            link: this.webLink(company.web),
          },
          { key: "email", value: company.email, copy: true, ltr: true },
          { key: "phone", value: company.phone, copy: true, ltr: true },
          { key: "address", value: company.address },
          { key: "postal_code", value: company.postal_code, ltr: true },
        ];
      if (this.step === "person")
        return [
          { key: "full_name", value: personal.name },
          { key: "country", value: personal.country, country: true },
          { key: "account", value: user?.name },
          { key: "account_email", value: user?.email, copy: true, ltr: true },
        ];
      if (this.step === "merchandise")
        return [
          {
            key: "description",
            value: this.request.product?.description,
            full: true,
          },
        ];
      if (this.step === "payout")
        return PAYOUT_FIELDS.map((key) => ({
          key: `bank_${key}`,
          value: bank[key],
          copy: ["account_number", "routing_number", "iban", "swift"].includes(
            key,
          ),
          ltr:
            key !== "name" &&
            key !== "account_name" &&
            key !== "branch_address",
          full: key === "branch_address",
        }));
      return null;
    },
  },
  watch: {
    "modelValue.id"() {
      this.reset();
    },
    "shop.id"() {
      this.reset();
    },
  },
  beforeUnmount() {
    this.decisionId++;
  },
  methods: {
    t(key: string, values: Record<string, unknown> = {}, plural?: number) {
      return plural === undefined
        ? this.$t(`${PREFIX}.${key}`, values)
        : this.$t(`${PREFIX}.${key}`, values, plural);
    },
    isUpload,
    reset() {
      this.decisionId++;
      this.busy = null;
      this.choice = null;
      this.step = "company";
      this.dialog_embed = false;
      this.selected_embed = null;
    },
    go(key: string) {
      if (!SECTIONS.includes(key)) return;
      this.step = key;
      if (this.$refs.scroll) this.$refs.scroll.scrollTop = 0;
    },
    typeOf(doc: any) {
      return VendorDocumentType[doc?.type];
    },
    typeLabel(doc: any) {
      return this.$te(`marketplace_requests_list.types.${doc?.type}`)
        ? this.$t(`marketplace_requests_list.types.${doc.type}`)
        : doc?.type || this.t("documents.document");
    },
    documentTitle(doc: any) {
      return doc?.title || this.typeLabel(doc);
    },
    fileMeta(file: any) {
      return [
        fileExtension(file.name),
        file.size ? this.numeralFormat(file.size, "0.[0] b") : null,
      ]
        .filter(Boolean)
        .join(" · ");
    },
    webLink(web: string | null) {
      if (!web) return null;
      return /^https?:\/\//i.test(web) ? web : `https://${web}`;
    },
    smartConvert(guide: string) {
      return SmartConvertTextToHtml(guide, false);
    },
    downloadLink(file: any) {
      return window.API.GET_SHOP_VENDOR_REQUEST_ATTACHMENT_DOWNLOAD_LINK(
        this.shop.id,
        this.request.id,
        file.id,
      );
    },
    showEmbed(doc: any) {
      this.selected_embed = doc;
      this.dialog_embed = true;
    },
    close() {
      this.$emit("close");
    },

    //━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    //―――――――――――――――― 🛒 Decision ▶ Accept or reject ――――――――――――――――
    //━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

    /** Sends the chosen decision; answers for another request, shop or a closed review are dropped. */
    decide(accept: boolean) {
      if (
        this.readOnly ||
        !this.request.id ||
        this.busy !== null ||
        this.step !== "decision" ||
        typeof accept !== "boolean" ||
        this.choice !== (accept ? "accept" : "reject")
      )
        return;
      const id = ++this.decisionId;
      const shopId = this.shop.id;
      const request = this.modelValue;
      const wasPending = this.status === "pending";
      const current = () =>
        id === this.decisionId &&
        this.shop.id === shopId &&
        this.modelValue === request;
      this.busy = accept ? "accept" : "reject";

      return axios
        .post(window.API.POST_SHOP_VENDOR_REQUESTS_ACCEPT(shopId, request.id), {
          accept,
        })
        .then(({ data }) => {
          if (!current()) return;
          if (data.error)
            return NotificationService.showErrorAlert(null, data.error_msg);
          // Keep the loaded applicant, attachments and vendor; the response has the request columns only.
          Object.assign(request, data.vendor_request);
          if (data.vendor) request.vendor = data.vendor;
          this.$emit("update", data.vendor_request);
          this.$emit("updated", request, data.vendor || null);
          // Only a first decision leaves the awaiting badge.
          if (wasPending && this.shop?.vendors?.waiting_count)
            this.shop.vendors.waiting_count--;
          this.close();
        })
        .catch((error) => {
          if (current()) NotificationService.showLaravelError(error);
        })
        .finally(() => {
          if (current()) this.busy = null;
        });
    },
  },
};
</script>

<style lang="scss" scoped>
// Geometry follows the approved canvas: 18px header title, 208px rail, 1152px body.
.b-request-review {
  &.v-card {
    display: flex;
    flex-direction: column;
    height: 100dvh;
    max-height: 100dvh;
    padding: 0;
    border-radius: 0 !important;
    background: var(--sd-modern-canvas, #f5f5f5);
    font-family: inherit;
    font-size: 14px;
    line-height: 1.6;
    overflow: hidden;
  }

  // ― Header
  &__head {
    flex: none;
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 14px 24px 14px 28px;
    background: rgb(var(--v-theme-surface));
    border-block-end: 1px solid var(--sd-modern-border);
  }
  &__mark {
    flex: none;
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 12px;
    background: var(--sd-modern-inset);
    color: var(--sd-modern-muted);
  }
  &__heading {
    flex: 1;
    min-width: 0;
    h1 {
      margin: 0;
      overflow: hidden;
      font-family: inherit;
      font-size: 18px;
      font-weight: 600;
      line-height: 26px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
  &__meta {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 10px;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 18px;
  }
  &__status {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: rgb(var(--v-theme-on-surface));
  }
  &__tag {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 1px 6px;
    border-radius: 6px;
    background: var(--sd-modern-inset);
    color: rgb(var(--v-theme-on-surface));
    font-size: 11px;
    line-height: 16.5px;
    text-decoration: none;
    white-space: nowrap;
    .v-icon {
      color: var(--sd-modern-muted);
    }
  }
  &__close {
    --sd-modern-icon-button-size: 40px;
  }

  // ― Body
  &__scroll {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  &__body {
    display: grid;
    grid-template-columns: 208px minmax(0, 1fr);
    gap: 26px;
    box-sizing: border-box;
    width: 100%;
    max-width: 1152px;
    margin: 0 auto;
    padding: 30px 28px 40px;
  }
  &__aside {
    position: sticky;
    top: 0;
    align-self: start;
    min-width: 0;
  }
  &__eyebrow {
    margin: 0;
    padding: 0 12px 8px;
    color: var(--sd-modern-muted);
    font-size: 11px;
    letter-spacing: 1.1px;
    line-height: 15px;
    text-transform: uppercase;
  }
  &__select {
    display: none;
  }
  &__rail.sd-modern-section-nav {
    display: grid;
    gap: 2px;
    padding: 0;
    > .sd-modern-section-nav__item {
      gap: 11px;
      min-height: 40px;
      padding: 0 12px;
      border-radius: 11px;
      color: rgb(var(--v-theme-on-surface));
      font-size: 13px;
      font-weight: 400;
      line-height: 19px;
      overflow-wrap: normal;
      > .v-icon {
        color: var(--sd-modern-muted);
      }
      &[aria-current="location"] {
        font-weight: 600;
        > .v-icon {
          color: rgb(var(--v-theme-on-surface));
        }
      }
    }
  }
  &__rail-label {
    flex: 1;
    min-width: 0;
  }
  &__rail-badge {
    color: var(--sd-modern-muted);
    font-size: 11px;
    font-weight: 400;
    white-space: nowrap;
  }
  &__rail-dot {
    width: 7px;
    height: 7px;
  }

  // Summary under the rail: applicant, status, sent date and files.
  &__summary {
    margin: 18px 0 0;
    padding: 4px 14px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 14px;
    background: rgb(var(--v-theme-surface));
    > div {
      padding: 9px 0;
      border-block-start: 1px solid var(--sd-modern-border);
      &:first-child {
        border-block-start: 0;
      }
    }
    dt {
      color: var(--sd-modern-muted);
      font-size: 10px;
      letter-spacing: 0.65px;
      line-height: 15px;
      text-transform: uppercase;
    }
    dd {
      margin: 3px 0 0;
      color: rgb(var(--v-theme-on-surface));
      font-size: 12px;
      line-height: 18px;
    }
    .b-request-review__status {
      gap: 7px;
    }
  }
  &__applicant {
    display: flex;
    align-items: center;
    gap: 8px;
    > span {
      min-width: 0;
    }
  }
  &__name {
    display: block;
  }
  &__email {
    display: block;
    overflow: hidden;
    color: var(--sd-modern-muted);
    font-size: 11px;
    line-height: 15px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__files {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }

  // ― Section
  &__main {
    min-width: 0;
  }
  &__section-head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 16px;
    margin-block-end: 14px;
    h2 {
      margin: 0;
      font-family: inherit;
      font-size: 20px;
      font-weight: 600;
      letter-spacing: -0.2px;
      line-height: 28px;
    }
    p {
      margin: 3px 0 0;
      color: var(--sd-modern-muted);
      font-size: 13px;
      line-height: 20px;
    }
  }
  &__end-link {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: rgb(var(--v-theme-primary));
    font-size: 13px;
    line-height: 19px;
    text-decoration: none;
    white-space: nowrap;
  }
  &__box {
    padding: 6px 22px 10px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 18px;
    background: rgb(var(--v-theme-surface));
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.025);
  }
  &__facts {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: 28px;
    margin: 0;
    > div {
      min-width: 0;
      padding: 12px 0;
    }
    dt {
      color: var(--sd-modern-muted);
      font-size: 10px;
      letter-spacing: 0.65px;
      line-height: 15px;
      text-transform: uppercase;
    }
    dd {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      margin: 3px 0 0;
      font-size: 14px;
      line-height: 21px;
      > :first-child {
        min-width: 0;
        overflow-wrap: anywhere;
        white-space: pre-line;
      }
    }
  }
  &__fact--full {
    grid-column: 1 / -1;
  }
  &__country {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  &__copy {
    --sd-modern-icon-button-size: 24px;
    color: var(--sd-modern-muted);
  }
  &__muted {
    color: var(--sd-modern-muted);
  }
  &__note {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 14px 4px 0;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 18px;
  }
  &__notice {
    display: flex;
    gap: 10px;
    margin: 14px 0 0;
    padding: 12px 14px;
    border-radius: 12px;
    background: var(--sd-modern-inset);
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
  }

  // ― Documents checklist
  &__checklist-head {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px 0 12px;
    border-block-end: 1px solid var(--sd-modern-border);
    > :first-child {
      flex: 1;
      font-size: 10px;
      font-weight: 500;
      letter-spacing: 0.65px;
      line-height: 15px;
      text-transform: uppercase;
    }
  }
  &__others {
    margin-block-start: 6px;
    border-block-start: 1px solid var(--sd-modern-border);
  }
  &__checklist-count {
    display: inline-flex;
    align-items: center;
    gap: 9px;
    font-size: 13px;
    line-height: 19px;
    strong {
      font-weight: 600;
    }
  }
  &__none {
    margin: 0;
    padding: 16px 0;
    color: var(--sd-modern-muted);
    font-size: 13px;
    line-height: 20px;
  }
  &__checklist {
    margin: 0;
    padding: 0;
    list-style: none;
    > li {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px 16px;
      padding: 16px 0;
      & + li {
        border-block-start: 1px solid var(--sd-modern-border);
      }
    }
  }
  &__doc-icon {
    flex: none;
    display: grid;
    place-items: center;
    width: 38px;
    height: 38px;
    border-radius: 11px;
    background: var(--sd-modern-inset);
    color: rgb(var(--v-theme-on-surface));
  }
  &__doc {
    flex: 1 1 260px;
    min-width: 0;
  }
  &__doc-title {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 8px;
    font-size: 14px;
    font-weight: 500;
    line-height: 21px;
  }
  &__doc-type {
    padding: 1px 6px;
    border-radius: 6px;
    background: var(--sd-modern-inset);
    color: var(--sd-modern-muted);
    font-size: 11px;
    font-weight: 400;
    line-height: 16.5px;
    white-space: nowrap;
  }
  &__doc-guide {
    margin-block-start: 2px;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 18px;
    overflow-wrap: anywhere;
    :deep(p) {
      margin: 0;
    }
  }
  &__doc-state {
    flex: 0 0 300px;
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }
  &__doc-note {
    flex: 1;
    min-width: 0;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 18px;
  }
  &__missing {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    flex: 1;
    font-size: 13px;
    line-height: 19px;
    .sd-modern-status__dot {
      width: 7px;
      height: 7px;
    }
  }
  &__files-list {
    display: grid;
    flex: 1;
    gap: 8px;
    min-width: 0;
  }
  &__file {
    display: flex;
    align-items: center;
    gap: 10px;
    flex: 1;
    min-width: 0;
  }
  &__tick {
    flex: none;
    color: #2e9e5b;
  }
  &__file-text {
    flex: 1;
    min-width: 0;
  }
  &__file-name {
    display: block;
    overflow: hidden;
    font-size: 13px;
    line-height: 19px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__file-meta {
    display: block;
    color: var(--sd-modern-muted);
    font-size: 11px;
    line-height: 16px;
  }

  // ― Footer
  &__foot {
    flex: none;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
    padding: 12px 24px 12px 28px;
    background: rgb(var(--v-theme-surface));
    border-block-start: 1px solid var(--sd-modern-border);
    box-shadow: 0 -4px 14px rgba(0, 0, 0, 0.04);
  }
  &__foot-note {
    display: inline-flex;
    align-items: center;
    flex: 1;
    gap: 8px;
    min-width: 0;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 18px;
  }
  &__reject.v-btn {
    border-color: rgba(194, 51, 58, 0.45);
    color: #c2333a;
  }
  &__locked.v-btn.v-btn--disabled {
    background: var(--sd-modern-inset);
    color: rgba(var(--v-theme-on-surface), 0.38);
    opacity: 1;
  }
}

// At 720px and below the rail becomes a section select.
@media (max-width: 720px) {
  .b-request-review {
    &__head {
      padding: 12px 14px 12px 16px;
    }
    &__body {
      grid-template-columns: minmax(0, 1fr);
      gap: 18px;
      padding: 18px 14px 28px;
    }
    &__aside {
      position: static;
    }
    &__eyebrow,
    &__rail,
    &__summary {
      display: none !important;
    }
    &__select {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 15px;
      label {
        color: var(--sd-modern-muted);
        font-size: 12px;
      }
      select {
        width: min(230px, 70%);
        min-height: 44px;
        padding: 8px 0;
        border-block-end: 1px solid var(--sd-modern-border);
        background: transparent;
        color: rgb(var(--v-theme-on-surface));
        font-family: inherit;
        font-size: 16px;
        appearance: auto;
        &:focus-visible {
          outline: 2px solid rgb(var(--v-theme-primary));
          outline-offset: 3px;
        }
      }
    }
    &__box {
      padding: 4px 16px 8px;
    }
    &__facts {
      grid-template-columns: minmax(0, 1fr);
    }
    &__doc-state {
      flex-basis: 100%;
    }
    &__foot {
      padding: 12px 14px;
    }
    &__foot-note {
      flex-basis: 100%;
    }
    &__foot .v-btn {
      flex: 1 1 0;
      min-height: 44px;
    }
  }
}
@media (pointer: coarse) {
  .b-request-review {
    :deep(.sd-modern-icon-button) {
      --sd-modern-icon-button-size: 44px;
    }
  }
}
</style>
