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
    class="b-email-editor text-start"
    :class="{
      'b-email-editor--tab': !!section,
      'b-email-editor--wide': section === 'design',
    }"
    v-bind="$attrs"
  >
    <div class="sd-modern-content b-email-editor__content">
      <header v-if="!section" class="b-email-editor__page-header">
        <div class="sd-modern-title">
          <v-icon size="18" aria-hidden="true">outgoing_mail</v-icon>
          <div>
            <h1 class="sd-modern-title-text">
              {{
                $t(
                  email
                    ? "email_builder.workspace.title"
                    : "email_builder.workspace.create_title",
                )
              }}
            </h1>
            <p class="sd-modern-subtitle">
              {{
                $t(
                  email
                    ? "email_builder.workspace.subtitle"
                    : "email_builder.workspace.create_subtitle",
                )
              }}
            </p>
          </div>
        </div>
        <span class="sd-modern-status sd-modern-status--plain"
          ><span
            class="sd-modern-status__dot"
            :class="emailStateTone"
            aria-hidden="true"
          />{{ emailStateLabel }}</span
        >
      </header>
      <div class="b-email-editor__layout">
        <nav
          v-if="!section"
          class="sd-modern-section-nav b-email-editor__nav"
          :aria-label="$t('email_builder.workspace.title')"
        >
          <button
            v-for="section in editorSections"
            :key="section.key"
            type="button"
            class="sd-modern-section-nav__item"
            :aria-current="
              active_section === section.key ? 'location' : undefined
            "
            @click="active_section = section.key"
          >
            <v-icon size="17" aria-hidden="true">{{ section.icon }}</v-icon
            ><span>{{ section.title }}</span>
          </button>
          <p class="b-email-editor__nav-help">
            <v-icon size="14" aria-hidden="true">info_outline</v-icon
            >{{ $t("email_builder.workspace.save_help") }}
          </p>
        </nav>
        <div class="b-email-editor__workspace">
          <div
            v-if="email?.sent || !hasWriteAccess"
            class="sd-modern-notice b-email-editor__readonly"
            role="status"
          >
            <v-icon size="17" aria-hidden="true">info_outline</v-icon>
            <p>
              {{
                $t(
                  email?.sent
                    ? "email_builder.workspace.sent_readonly"
                    : "email_builder.workspace.read_only",
                )
              }}
            </p>
          </div>
          <div
            v-else-if="email?.in_que"
            class="sd-modern-notice b-email-editor__readonly"
            role="status"
          >
            <v-icon size="17" aria-hidden="true">{{
              is_rejected ? "feedback" : "lock_outline"
            }}</v-icon>
            <!-- A rejected request stays queued until it is cancelled. -->
            <div v-if="is_rejected">
              <p>{{ $t("email_builder.workspace.rejected_locked") }}</p>
              <p v-if="reviewNote" class="b-email-editor__review-note">
                {{ $t("email_builder.workspace.review_note") }}:
                <bdi>{{ reviewNote }}</bdi>
              </p>
            </div>
            <p v-else>{{ $t("email_builder.workspace.queued_locked") }}</p>
          </div>

          <!-- ██████████████████████████ Config ██████████████████████████ -->
          <section
            v-show="active_section === 'general'"
            class="sd-modern-widget b-email-editor__panel"
          >
            <header class="sd-modern-header">
              <div>
                <h2 class="sd-modern-title-text">
                  {{ $t("email_builder.workspace.general_title") }}
                </h2>
                <p class="sd-modern-subtitle">
                  {{ $t("email_builder.workspace.general_subtitle") }}
                </p>
              </div>
              <v-btn
                class="sd-modern-icon-button sd-modern-info-button"
                icon
                variant="text"
                :aria-label="$t('email_builder.workspace.general_title')"
                ><v-icon size="15" aria-hidden="true">info_outline</v-icon
                ><v-tooltip
                  activator="parent"
                  location="top"
                  open-on-click
                  content-class="sd-modern-tooltip text-start"
                  >{{ $t("email_builder.workspace.internal_name_help") }}
                  {{ $t("email_builder.workspace.currency_locked") }}
                  {{ $t("email_builder.workspace.save_help") }}</v-tooltip
                ></v-btn
              >
            </header>
            <v-form
              ref="form"
              class="b-email-editor__fields sd-modern-underlined-field"
              :disabled="!can_edit"
              @submit.prevent="saveEmail()"
            >
              <div class="b-email-editor__field-full">
                <v-text-field
                  id="mail_name"
                  v-model="mail_name"
                  :rules="[GlobalRules.required()]"
                  :label="$t('email_builder.workspace.internal_name') + ' *'"
                  :messages="$t('email_builder.workspace.internal_name_help')"
                  maxlength="255"
                  required
                  variant="underlined"
                /><u-smart-suggestion
                  :samples="$tm('suggestions.shop_email.name')"
                  :class="{ 'b-email-editor__inactive': !can_edit }"
                  :inert="!can_edit || undefined"
                  add-session
                  @select="
                    (v) => {
                      if (can_edit) mail_name = v;
                    }
                  "
                />
              </div>
              <v-text-field
                v-if="email"
                class="b-email-editor__currency-field"
                :model-value="mail_currency"
                :label="$t('global.commons.currency')"
                :messages="$t('email_builder.workspace.currency_locked')"
                variant="underlined"
                readonly
              >
                <template #prepend-inner>
                  <u-currency-icon :currency="mail_currency" flag-only small />
                </template>
                <template #append-inner>
                  <v-icon size="14" aria-hidden="true">lock_outline</v-icon>
                </template>
              </v-text-field>
              <u-currency-input
                v-else
                v-model="mail_currency"
                :active-currencies="shop.currencies"
                :return-object="false"
                :label="$t('global.commons.currency')"
                :messages="$t('email_builder.workspace.currency_locked')"
                variant="underlined"
              />
              <!-- ━━━━━━━━━━━━━━━━━━━━━━━━ 🆑 Cluster ━━━━━━━━━━━━━━━━━━━━━━━━ -->
              <b-cluster-input
                v-model="cluster_id"
                :return-object="false"
                clearable
                no-home
                :label="$t('email_builder.workspace.cluster')"
                :messages="$t('email_builder.workspace.cluster_help')"
                variant="underlined"
              />
            </v-form>
            <footer class="b-email-editor__actions">
              <span>{{ $t("email_builder.workspace.changes_apply") }}</span
              ><v-btn
                class="sd-modern-button sd-modern-button--primary"
                variant="flat"
                color="primary"
                :prepend-icon="email ? 'save' : 'add'"
                :disabled="!can_edit || busy_send"
                :loading="busy_save"
                @click="saveEmail()"
                >{{
                  $t(
                    email
                      ? "email_builder.workspace.save"
                      : "email_builder.workspace.create",
                  )
                }}</v-btn
              >
            </footer>
          </section>

          <!-- ██████████████████████████ Design ██████████████████████████ -->
          <section
            v-show="active_section === 'design'"
            class="b-email-editor__design"
            :aria-label="$t('email_builder.workspace.design_title')"
          >
            <!-- Campaign tab page head: name, save state, next step and Save. -->
            <b-email-campaign-head
              v-if="section"
              :name="mail_name"
              :color="structure.color_1"
            >
              <template #meta>
                <span v-if="email?.updated_at">{{
                  t("saved_ago", { time: getFromNowString(email.updated_at) })
                }}</span>
                <span
                  v-if="email && can_edit"
                  class="sd-modern-status sd-modern-status--plain"
                  role="status"
                  ><span
                    class="sd-modern-status__dot"
                    :class="{ 'sd-modern-status__dot--warning': isDirty }"
                    aria-hidden="true"
                  />{{
                    $t(
                      isDirty
                        ? "email_builder.workspace.unsaved_changes"
                        : "email_builder.workspace.all_saved",
                    )
                  }}</span
                >
              </template>
              <template #actions>
                <v-btn
                  v-if="hasRoute('BPageEmailMarketingReview')"
                  class="sd-modern-button sd-modern-button--inline"
                  variant="text"
                  color="primary"
                  :append-icon="$t('icons.arrow_next')"
                  :to="{ name: 'BPageEmailMarketingReview' }"
                  >{{ t("next_review") }}</v-btn
                >
                <v-btn
                  class="sd-modern-button sd-modern-button--primary"
                  variant="flat"
                  color="primary"
                  prepend-icon="check"
                  :disabled="!can_edit || busy_send"
                  :loading="busy_save"
                  @click="saveEmail()"
                  >{{ $t("email_builder.workspace.save")
                  }}<span class="b-email-editor__kbd" aria-hidden="true"
                    >Ctrl S</span
                  ></v-btn
                >
              </template>
            </b-email-campaign-head>

            <!-- What recipients see before opening: From, Subject and Preview text. -->
            <section
              v-if="email"
              class="sd-modern-widget b-email-editor__inbox-strip sd-modern-underlined-field"
              :aria-label="t('inbox_strip')"
            >
              <div class="b-email-editor__from">
                <span>{{ t("from") }}</span>
                <bdi dir="ltr">{{ senderName }} · {{ fromAddress || "—" }}</bdi>
                <router-link
                  v-if="section && hasRoute('BPageEmailMarketingReview')"
                  :to="{ name: 'BPageEmailMarketingReview' }"
                  >{{ t("change_in_review") }}</router-link
                >
              </div>
              <div class="b-email-editor__strip-subject">
                <v-text-field
                  v-model="mail_subject"
                  :disabled="!can_edit || busy_save || busy_send"
                  :label="$t('email_builder.workspace.subject')"
                  :rules="[GlobalRules.counter(120)]"
                  counter="120"
                  variant="underlined"
                >
                  <template v-if="can_edit" #append-inner>
                    <v-menu content-class="text-start" max-width="360">
                      <template #activator="{ props }">
                        <v-btn
                          v-bind="props"
                          class="sd-modern-button sd-modern-button--inline"
                          variant="text"
                          size="small"
                          append-icon="expand_more"
                          >{{ t("suggestions") }}</v-btn
                        >
                      </template>
                      <v-list density="compact" class="text-start">
                        <v-list-item
                          v-for="(sample, i) in subjectSamples"
                          :key="i"
                          :title="sample"
                          @click="mail_subject = sample"
                        />
                      </v-list>
                    </v-menu>
                  </template>
                </v-text-field>
              </div>
              <v-text-field
                v-model="structure.preheader"
                class="b-email-editor__strip-preheader"
                :disabled="!can_edit || busy_save || busy_send"
                :label="$t('email_builder.workspace.preview_text')"
                :messages="$t('email_builder.workspace.preview_text_help')"
                :rules="[GlobalRules.counter(140)]"
                counter="140"
                maxlength="140"
                variant="underlined"
              />
            </section>

            <b-email-designer
              :structure="structure"
              :shop="shop"
              :email="email"
              :editable="editMode && canWriteCurrent()"
              :sender-name="senderName"
              :subject="mail_subject"
              @drop-file="loadFileTemplate"
              @apply-template="applyTemplate"
              @use-design="useDesign"
              @insert-tag="insertTag"
            >
              <template #toolbar>
                <v-menu content-class="text-start" location="bottom end">
                  <template #activator="{ props }">
                    <v-btn
                      v-bind="props"
                      class="sd-modern-button"
                      variant="outlined"
                      prepend-icon="description"
                      append-icon="expand_more"
                      >{{ t("file") }}</v-btn
                    >
                  </template>
                  <v-list
                    class="text-start b-email-editor__file-menu"
                    :aria-label="t('file')"
                  >
                    <v-list-item
                      v-if="editMode"
                      prepend-icon="upload"
                      :title="t('file_import')"
                      :subtitle="t('file_import_help')"
                      @click="showLoadFile"
                    />
                    <v-list-item
                      v-if="email"
                      prepend-icon="download"
                      :title="t('file_export')"
                      :subtitle="t('file_export_help')"
                      @click="downloadJson"
                    />
                    <v-list-item
                      v-if="email"
                      prepend-icon="code"
                      :title="t('file_html')"
                      :subtitle="t('file_html_help')"
                      :disabled="busy_html"
                      @click="downloadHtml"
                    />
                    <v-list-item
                      v-if="email"
                      prepend-icon="open_in_new"
                      :title="t('file_open')"
                      :subtitle="t('file_open_help')"
                      :href="renderUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                    />
                    <p class="b-email-editor__file-tip">
                      {{ t("file_tip") }}
                    </p>
                  </v-list>
                </v-menu>
              </template>
            </b-email-designer>

            <p class="b-email-editor__design-note">
              <v-icon size="15" aria-hidden="true">info_outline</v-icon
              >{{ t("design_note") }}
            </p>

            <footer v-if="!section" class="b-email-editor__actions">
              <span
                v-if="email && can_edit"
                class="sd-modern-status sd-modern-status--plain"
                role="status"
                ><span
                  class="sd-modern-status__dot"
                  :class="{ 'sd-modern-status__dot--warning': isDirty }"
                  aria-hidden="true"
                />{{
                  $t(
                    isDirty
                      ? "email_builder.workspace.unsaved_changes"
                      : "email_builder.workspace.all_saved",
                  )
                }}</span
              >
              <span v-else>{{
                $t("email_builder.workspace.changes_apply")
              }}</span
              ><v-btn
                class="sd-modern-button sd-modern-button--primary"
                variant="flat"
                color="primary"
                :prepend-icon="email ? 'save' : 'add'"
                :disabled="!can_edit || busy_send"
                :loading="busy_save"
                @click="saveEmail()"
                >{{
                  $t(
                    email
                      ? "email_builder.workspace.save"
                      : "email_builder.workspace.create",
                  )
                }}</v-btn
              >
            </footer>
          </section>

          <!-- ██████████████████████████ Review & send ██████████████████████████ -->
          <section
            v-show="active_section === 'send'"
            class="b-email-editor__review"
            :aria-label="$t('email_builder.workspace.send_title')"
          >
            <b-email-campaign-head
              v-if="section"
              :name="mail_name"
              :color="structure.color_1"
            >
              <template #meta>
                <span v-if="email?.updated_at">{{
                  t("saved_ago", { time: getFromNowString(email.updated_at) })
                }}</span>
                <span
                  v-if="email && can_edit && isDirty"
                  class="sd-modern-status sd-modern-status--plain"
                  role="status"
                  ><span
                    class="sd-modern-status__dot sd-modern-status__dot--warning"
                    aria-hidden="true"
                  />{{ $t("email_builder.workspace.unsaved_changes") }}</span
                >
              </template>
              <template #actions>
                <v-btn
                  v-if="email"
                  class="sd-modern-button sd-modern-button--inline"
                  variant="text"
                  color="primary"
                  append-icon="open_in_new"
                  :href="renderUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  >{{ t("file_open") }}</v-btn
                >
              </template>
            </b-email-campaign-head>
            <header v-else class="sd-modern-header">
              <div>
                <h2 class="sd-modern-title-text">
                  {{ $t("email_builder.workspace.send_title") }}
                </h2>
                <p class="sd-modern-subtitle">
                  {{ $t("email_builder.workspace.send_subtitle") }}
                </p>
              </div>
            </header>

            <div v-if="!email" class="sd-modern-notice" role="status">
              <v-icon size="18" aria-hidden="true">info_outline</v-icon>
              <span>{{ $t("email_builder.workspace.create_first") }}</span>
            </div>

            <!-- Once requested, this panel replaces the Request review bar. -->
            <b-email-review-state
              v-if="email && (email.in_que || email.sent)"
              :email="email"
              :reviewer="email_settings?.reviewer || null"
              :can-review="canReview"
              :blocks-own-approval="blocksOwnApproval"
              :can-write="hasWriteAccess"
              :queue="queueEntry"
              :price="billing?.price || null"
              :wallet="billing?.wallet || null"
              :recipients="users_count"
              :batch-size="billing?.limits?.batch_size || 0"
              :run-minutes="billing?.limits?.run_minutes || 0"
              :wait-days="billing?.limits?.wait_funds_days || 0"
              :provider="providerTitle"
              :busy="busy_send || busy_review || busy_save"
              @cancel="sendMail(false)"
              @approve="(note) => reviewAction('ACCEPT', note)"
              @reject="(note) => reviewAction('REJECT', note)"
              @edit-design="editAfterReject()"
              @request-again="requestAgain()"
            />

            <v-form
              v-if="email"
              ref="send_form"
              class="b-email-editor__review-grid"
              @submit.prevent="requestReview()"
            >
              <div class="b-email-editor__review-col">
                <b-email-review-checks
                  v-if="!email.sent"
                  :checks="reviewChecks"
                />

                <b-email-review-card
                  icon="mail_outline"
                  :title="tr('sender_title')"
                  :subtitle="tr('sender_help')"
                >
                  <div
                    class="b-email-editor__review-row sd-modern-underlined-field"
                  >
                    <v-text-field
                      v-model="mail_sender_name"
                      class="b-email-editor__review-name"
                      :disabled="!can_edit || busy_save || busy_send"
                      :label="tr('from_name')"
                      :placeholder="defaultSenderName"
                      persistent-placeholder
                      :messages="tr('from_name_help')"
                      :rules="[GlobalRules.counter(64)]"
                      counter="64"
                      maxlength="64"
                      variant="underlined"
                    />
                    <v-text-field
                      :model-value="fromAddress || '—'"
                      class="b-email-editor__sender b-email-editor__review-address"
                      dir="ltr"
                      readonly
                      :label="tr('from_address')"
                      :messages="tr('from_address_help', { provider: providerTitle })"
                      variant="underlined"
                    />
                  </div>
                  <div class="sd-modern-underlined-field b-email-editor__review-field">
                    <v-text-field
                      v-model="mail_subject"
                      :disabled="!can_edit || busy_save || busy_send"
                      :label="$t('email_builder.workspace.subject')"
                      :rules="[GlobalRules.counter(120), GlobalRules.required()]"
                      counter="120"
                      variant="underlined"
                    />
                    <div
                      v-if="can_edit && subjectSamples.length"
                      class="b-email-editor__chips"
                    >
                      <button
                        v-for="(sample, i) in subjectSamples.slice(0, 3)"
                        :key="i"
                        type="button"
                        @click="mail_subject = sample"
                      >
                        {{ sample }}
                      </button>
                      <v-menu content-class="text-start" max-width="360">
                        <template #activator="{ props }">
                          <v-btn
                            v-bind="props"
                            class="sd-modern-icon-button"
                            icon
                            variant="text"
                            size="small"
                            :aria-label="tr('more_suggestions')"
                            ><v-icon size="16" aria-hidden="true"
                              >more_horiz</v-icon
                            ></v-btn
                          >
                        </template>
                        <v-list density="compact" class="text-start">
                          <v-list-item
                            v-for="(sample, i) in subjectSamples"
                            :key="i"
                            :title="sample"
                            @click="mail_subject = sample"
                          />
                        </v-list>
                      </v-menu>
                    </div>
                  </div>
                  <div class="sd-modern-underlined-field b-email-editor__review-field">
                    <v-text-field
                      v-model="structure.preheader"
                      :disabled="!can_edit || busy_save || busy_send"
                      :label="$t('email_builder.workspace.preview_text')"
                      :messages="tr('preview_text_help')"
                      :rules="[GlobalRules.counter(140)]"
                      counter="140"
                      maxlength="140"
                      variant="underlined"
                    />
                  </div>
                  <b-email-inbox-preview
                    :sender="senderName"
                    :subject="mail_subject"
                    :preheader="structure.preheader"
                    :color="structure.color_1"
                    :time="sendClock"
                  />
                </b-email-review-card>

                <b-email-review-card
                  v-if="!email.sent"
                  icon="science"
                  :title="tr('test_title')"
                  :subtitle="tr('test_help')"
                >
                  <div class="b-email-editor__review-test sd-modern-underlined-field">
                    <v-text-field
                      :model-value="USER()?.email"
                      dir="ltr"
                      readonly
                      :label="tr('test_to')"
                      :messages="tr('test_to_help')"
                      variant="underlined"
                    />
                    <v-btn
                      class="sd-modern-button"
                      variant="outlined"
                      prepend-icon="send"
                      :disabled="!canSendTest"
                      :loading="busy_test"
                      @click="sendTest()"
                      >{{ tr("test_send") }}</v-btn
                    >
                  </div>
                  <p class="b-email-editor__review-small">
                    {{
                      tr("test_note", {
                        provider: providerTitle,
                        from: fromAddress || "—",
                      })
                    }}
                  </p>
                  <p
                    v-if="test_sent_at"
                    class="b-email-editor__review-done"
                    role="status"
                  >
                    <v-icon size="16" color="success" aria-hidden="true"
                      >check</v-icon
                    >{{
                      tr("test_done", {
                        provider: providerTitle,
                        time: getLocalTimeString(test_sent_at),
                      })
                    }}
                  </p>
                </b-email-review-card>
              </div>

              <div
                v-if="!email.sent"
                class="b-email-editor__review-col b-email-editor__review-col--side"
              >
                <b-email-review-card
                  icon="schedule"
                  :title="tr('delivery_title')"
                  :subtitle="tr('delivery_help')"
                >
                  <u-smart-select
                    v-model="schedule_enable"
                    :items="deliveryChoices"
                    item-value="id"
                    item-text="title"
                    item-description="description"
                    item-icon="icon"
                    accessible
                    force-show-all
                    :aria-label="tr('delivery_title')"
                    :disabled="!can_edit || busy_save || busy_send"
                    class="sd-modern-smart-select b-email-editor__timing"
                    border
                  />
                  <div
                    v-show="schedule_enable"
                    class="sd-modern-underlined-field b-email-editor__schedule-field"
                  >
                    <u-date-input
                      v-model="mail_schedule"
                      :disabled="
                        !can_edit || !schedule_enable || busy_save || busy_send
                      "
                      :label="$t('email_builder.workspace.schedule_at')"
                      :min="new Date().toISOString()"
                      :placeholder="$t('email_builder.schedule_placeholder')"
                      clearable
                      return-utc
                      variant="underlined"
                    />
                    <div
                      v-if="invalid_schedule"
                      class="sd-modern-notice"
                      role="alert"
                    >
                      <v-icon size="18" color="error" aria-hidden="true"
                        >error_outline</v-icon
                      >
                      <span>{{
                        $t("email_builder.workspace.invalid_schedule")
                      }}</span>
                    </div>
                  </div>
                  <p class="b-email-editor__review-small">
                    {{ tr("time_zone", { zone: browserTimeZone })
                    }}<template v-if="schedule_enable && utcClock">
                      {{ tr("saved_utc", { time: utcClock }) }}</template
                    >
                  </p>
                  <b-email-batch-plan
                    :recipients="users_count || 0"
                    :batch-size="billing?.limits?.batch_size || 0"
                    :run-minutes="billing?.limits?.run_minutes || 0"
                    :start="schedule_enable ? mail_schedule : null"
                    :provider="providerTitle"
                  />
                </b-email-review-card>

                <b-email-fee-card
                  :price="billing?.price || null"
                  :wallet="billing?.wallet || null"
                  :recipients="users_count"
                  :batch-size="billing?.limits?.batch_size || 0"
                  :provider="providerTitle"
                />

                <b-email-approval-card
                  v-if="!email.in_que"
                  :reviewer="email_settings?.reviewer || null"
                  :steps="approvalSteps"
                  :current="0"
                />
              </div>
            </v-form>

            <!-- Request bar: the one action of this tab, with what it will do. -->
            <section
              v-if="email && !email.in_que && !email.sent"
              class="sd-modern-widget b-email-editor__request"
              :aria-label="tr('request_review')"
            >
              <div>
                <strong>{{
                  requestReady ? tr("request_ready") : tr("request_blocked")
                }}</strong>
                <span>{{
                  requestReady ? requestSummary : tr("request_blocked_help")
                }}</span>
              </div>
              <v-btn
                class="sd-modern-button sd-modern-button--primary"
                variant="flat"
                color="primary"
                size="large"
                :prepend-icon="schedule_enable ? 'schedule_send' : 'send'"
                :disabled="sendDisabled || !requestReady"
                :loading="busy_save || busy_send"
                @click="requestReview()"
                >{{ tr("request_review") }}</v-btn
              >
            </section>
          </section>

          <footer v-if="!section" class="b-email-editor__section-footer">
            <v-btn
              class="sd-modern-button sd-modern-button--inline"
              variant="text"
              color="primary"
              :disabled="sectionIndex === 0"
              prepend-icon="arrow_back"
              @click="active_section = editorSections[sectionIndex - 1].key"
              >{{ $t("global.actions.previous") }}</v-btn
            ><span
              >{{ editorSections[sectionIndex].title }} ·
              {{ $n(sectionIndex + 1) }} / {{ $n(editorSections.length) }}</span
            ><v-btn
              class="sd-modern-button sd-modern-button--inline"
              variant="text"
              color="primary"
              :disabled="sectionIndex === editorSections.length - 1"
              append-icon="arrow_forward"
              @click="active_section = editorSections[sectionIndex + 1].key"
              >{{ $t("global.actions.next") }}</v-btn
            >
          </footer>
        </div>
      </div>
    </div>
    <slot />

    <v-dialog v-model="load_file" max-width="570" scrollable
      ><v-card class="sd-modern-widget b-email-editor-dialog text-start"
        ><header class="sd-modern-header">
          <div>
            <h2 class="sd-modern-title-text">
              {{ $t("email_builder.workspace.import_template") }}
            </h2>
            <p class="sd-modern-subtitle">
              {{ $t("email_builder.workspace.import_template_help") }}
            </p>
          </div>
          <v-btn
            class="sd-modern-icon-button"
            icon
            variant="text"
            :aria-label="$t('global.actions.close')"
            @click="load_file = false"
            ><v-icon size="17" aria-hidden="true">close</v-icon
            ><v-tooltip
              activator="parent"
              location="top"
              content-class="sd-modern-tooltip text-start"
              >{{ $t("global.actions.close") }}</v-tooltip
            ></v-btn
          >
        </header>
        <s-drop-zone
          extension=".smail"
          icon="all_inbox"
          :label="$t('email_builder.workspace.import_template')"
          :hint="$t('email_builder.workspace.import_template_help')"
          @select:file="
            (event) => {
              loadFileTemplate(event);
              load_file = false;
            }
          " /></v-card
    ></v-dialog>
    <v-dialog v-model="show_guide" max-width="650" scrollable
      ><v-card class="sd-modern-widget b-email-editor-dialog text-start"
        ><header class="sd-modern-header">
          <h2 class="sd-modern-title-text">
            {{ $t("email_builder.workspace.guide_title") }}
          </h2>
          <v-btn
            class="sd-modern-icon-button"
            icon
            variant="text"
            :aria-label="$t('global.actions.close')"
            @click="show_guide = false"
            ><v-icon size="17" aria-hidden="true">close</v-icon
            ><v-tooltip
              activator="parent"
              location="top"
              content-class="sd-modern-tooltip text-start"
              >{{ $t("global.actions.close") }}</v-tooltip
            ></v-btn
          >
        </header>
        <p class="sd-modern-subtitle">
          {{ $t("email_builder.workspace.guide_intro") }}
        </p>
        <ol class="b-email-editor-dialog__steps">
          <li
            v-for="step in [
              'create',
              'audience',
              'design',
              'save',
              'request',
              'approve',
              'sending',
            ]"
            :key="step"
          >
            {{ $t("email_builder.workspace.guide_" + step) }}
          </li>
        </ol>
        <div class="b-email-editor__reviewer">
          <v-avatar size="30"
            ><v-img :src="getUserAvatar(review_user_id)"
          /></v-avatar>
          <div class="b-email-editor__reviewer-copy">
            {{ review_user?.name || $t("email_builder.workspace.reviewer")
            }}<small v-if="review_user">{{ review_user.email }}</small>
          </div>
          <v-btn
            class="sd-modern-button sd-modern-button--inline"
            color="primary"
            variant="text"
            prepend-icon="settings"
            :to="{ name: 'BPageShopSettingEmail' }"
            >{{ $t("email_builder.workspace.reviewer_settings") }}
            <v-tooltip
              activator="parent"
              location="top"
              :open-on-focus="true"
              :persistent="false"
              content-class="sd-modern-tooltip text-start"
              >{{
                $t("email_builder.workspace.reviewer_settings_help")
              }}</v-tooltip
            >
          </v-btn>
        </div></v-card
      ></v-dialog
    >
  </div>
</template>

<script lang="ts">
import UCurrencyIcon from "../../../ui/currency/icon/UCurrencyIcon.vue";
import { ShopPermissionRegions } from "@selldone/core-js/enums/permission/ShopPermissions.ts";
import BEmailCampaignHead from "./head/BEmailCampaignHead.vue";
import { buildEmailTemplate } from "./design/EmailTemplates.ts";
import BEmailDesigner from "./design/BEmailDesigner.vue";
import { emailIsValidDesign } from "./design/EmailBlocks.ts";
import BEmailReviewCard from "./send/BEmailReviewCard.vue";
import BEmailReviewChecks from "./send/BEmailReviewChecks.vue";
import BEmailInboxPreview from "./send/BEmailInboxPreview.vue";
import BEmailBatchPlan from "./send/BEmailBatchPlan.vue";
import BEmailFeeCard from "./send/BEmailFeeCard.vue";
import BEmailApprovalCard from "./send/BEmailApprovalCard.vue";
import BEmailReviewState from "./send/BEmailReviewState.vue";
import UDateInput from "../../../ui/date/input/UDateInput.vue";
import UCurrencyInput from "../../../ui/currency/input/UCurrencyInput.vue";
import { SetupService } from "@selldone/core-js/server/SetupService";
import SDropZone from "../../../ui/uploader/SDropZone.vue";
import UTextValueDashed from "../../../ui/text/value-dashed/UTextValueDashed.vue";
import USmartSelect from "../../../ui/smart/select/USmartSelect.vue";
import { EmailProviders } from "@selldone/core-js/enums/email/EmailProviders";
import USmartToggle from "../../../ui/smart/toggle/USmartToggle.vue";
import USmartSuggestion from "../../../ui/smart/suggestion/USmartSuggestion.vue";
import BEmailMarketingSendFlow from "./flow/BEmailMarketingSendFlow.vue";

import BClusterInput from "../../cluster/input/BClusterInput.vue";
import USmartMenu from "../../../ui/smart/menu/USmartMenu.vue";
import ScrollHelper from "@selldone/core-js/utils/scroll/ScrollHelper";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import { FileHelper } from "@selldone/core-js";

import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

var WebFont = require("webfontloader");
export default {
  name: "BEmailMarketingEditor",
  mixins: [DateMixin],

  components: {
    UCurrencyIcon,
    USmartMenu,
    BClusterInput,

    BEmailMarketingSendFlow,
    USmartSuggestion,
    USmartToggle,
    USmartSelect,
    UTextValueDashed,
    SDropZone,
    UCurrencyInput,
    UDateInput,
    BEmailCampaignHead,
    BEmailDesigner,
    BEmailReviewCard,
    BEmailReviewChecks,
    BEmailInboxPreview,
    BEmailBatchPlan,
    BEmailFeeCard,
    BEmailApprovalCard,
    BEmailReviewState,
  },

  props: {
    email: {
      require: false,
    },
    initialConfig: {
      type: Object,
      default: null,
    },
    service: {}, // enable    cost

    shop: {
      require: true,
    },
    structure: {
      require: true,
    },
    hasEditMode: {
      type: Boolean,
      default: false,
    },
    // One campaign tab (general | design | send): hides the section rail.
    section: {
      type: String,
      default: null,
    },

    mailService: {
      // Custom mail service info (Mailgun, ...)
      required: false,
      type: Object,
    },
  },

  data() {
    return {
      current_dir: null, //Global kepp current dir

      //-----------------------
      edit_name: !this.$props.email, // initial by edit mode when add new email

      mail_name: null,
      mail_subject: "",
      mail_from: "team",
      mail_schedule: null,
      schedule_enable: this.$props.email && !!this.$props.email.schedule_at,
      mail_currency: SetupService.DefaultCurrency(),

      cluster_id: null,

      //-----------------------

      dialog_send: false,

      //-----------------------

      filter: [],

      //-----------------------

      active_section: "general",
      request_epoch: 0,

      busy_save: false,

      loaded_fonts: [],

      load_file: false, // Dialog load file

      //-----------------------
      busy_send: false,

      busy_html: false,

      //-----------------------
      users_count: null,

      //-----------------------
      show_guide: false,

      busy_test: false,
      test_sent_to: null,
      saved_snapshot: null, // Draft as last loaded or saved, for unsaved-change tracking.

      // Review & send: per-campaign From name, shop email settings and billing context.
      mail_sender_name: "",
      email_settings: null,
      billing: null,
      review_context_for: null,
      busy_review: false,
      test_sent_at: null,
      audience_error: false,
      audience_request: 0,

      CHECK_ICONS: {
        ok: "check_circle",
        warning: "error_outline",
        error: "cancel",
        pending: "hourglass_empty",
      },
      CHECK_COLORS: { ok: "success", warning: "warning", error: "error" },
    };
  },
  computed: {
    // Display name recipients see: Settings sender name, then the provider, then the shop.
    senderName() {
      return this.mail_sender_name?.trim() || this.defaultSenderName;
    },
    // Without a campaign override: Email marketing settings, then the provider, then the shop.
    defaultSenderName() {
      return (
        this.email_settings?.settings?.sender_name ||
        this.email_settings?.defaults?.sender_name ||
        this.mailService?.from_name ||
        this.shop?.title ||
        ""
      );
    },
    providerTitle() {
      return (
        this.service_provider?.title ||
        this.mailService?.driver ||
        this.$t("email_builder.review.your_provider")
      );
    },
    // Mirrors EmailMarketingSettings::CanReview; the server decides.
    canReview() {
      const info = this.email_settings;
      const me = this.USER?.()?.id;
      if (!info || !me) return false;
      return (
        !!info.is_owner ||
        info.settings?.approval === "marketing" ||
        info.reviewer?.id === me
      );
    },
    blocksOwnApproval() {
      return (
        !!this.email_settings?.settings?.block_own_approval &&
        this.email?.meta?.lifecycle?.requested_by?.id === this.USER?.()?.id
      );
    },
    queueEntry() {
      return (
        this.billing?.queue?.find(
          (item) => String(item.id) === String(this.email?.id),
        ) || null
      );
    },
    reviewChecks() {
      const t = (key, params) => this.$t("email_builder.review." + key, params);
      const route = (name, label) =>
        this.hasRoute(name) ? { label, to: { name } } : null;
      const checks = this.preflightChecks.map((check) => {
        const out = { ...check };
        if (check.key === "provider") {
          out.detail =
            check.state === "ok"
              ? t("check_provider_ok", { provider: this.providerTitle })
              : check.detail;
          out.action = route("BPageShopSettingEmail", t("action_email_settings"));
        } else if (check.key === "sender" && check.state === "ok") {
          out.detail = `${this.senderName} <${this.fromAddress}>`;
        } else if (check.key === "audience") {
          if (this.audience_error) {
            out.state = "error";
            out.detail = t("check_audience_failed");
          }
          out.action = route("BPageEmailMarketingAudience", t("action_audience"));
        } else if (
          (check.key === "links" || check.key === "images") &&
          check.state !== "ok"
        ) {
          out.action = route("BPageEmailMarketingDesign", t("action_fix_design"));
        }
        return out;
      });
      // Wallet: a short wallet never blocks the request; sending waits for funds.
      const price = this.billing?.price;
      const wallet = this.billing?.wallet;
      if (this.billing) {
        const fee = price && this.users_count !== null ? this.users_count * price.per_email : null;
        const money = (amount) => this.formatFee(amount, price?.currency || wallet?.currency);
        let state = "ok",
          detail;
        if (!price || !wallet) {
          state = "warning";
          detail = t("check_wallet_missing");
        } else if (!wallet.access || wallet.free == null || fee === null) {
          detail = t("check_wallet_hidden", { currency: price.currency });
        } else if (wallet.free < fee) {
          state = "warning";
          detail = t("check_wallet_short", { free: money(wallet.free), fee: money(fee) });
        } else {
          detail = t("check_wallet_ok", { free: money(wallet.free), fee: money(fee) });
        }
        checks.push({
          key: "wallet",
          state,
          title: t("check_wallet"),
          detail,
          action:
            state === "ok"
              ? null
              : route("BPageShopMarketingEmailBilling", t("action_billing")),
        });
      }
      return checks;
    },
    // Warnings never block the request; errors and unfinished checks do.
    requestReady() {
      return !this.reviewChecks.some(
        (check) => check.state === "error" || check.state === "pending",
      );
    },
    requestSummary() {
      const price = this.billing?.price;
      const fee =
        price && this.users_count !== null
          ? this.formatFee(this.users_count * price.per_email, price.currency)
          : "—";
      return this.$t("email_builder.review.request_summary", {
        count: this.users_count === null ? "—" : this.$n(this.users_count),
        fee,
        when:
          this.schedule_enable && this.mail_schedule
            ? this.getLocalTimeString(this.mail_schedule)
            : this.$t("email_builder.review.when_approved"),
      });
    },
    approvalSteps() {
      const t = (key, params) =>
        this.$t("email_builder.review.state." + key, params);
      const name = this.email_settings?.reviewer?.name || t("the_reviewer");
      return [
        this.$t("email_builder.review.step_you_request"),
        t("step_review", { name }),
        this.schedule_enable && this.mail_schedule
          ? t("step_sends_at", { date: this.getLocalTimeString(this.mail_schedule) })
          : t("step_sends_soon", { minutes: this.billing?.limits?.run_minutes || 0 }),
        this.$t("email_builder.review.step_report"),
      ];
    },
    // Clock time shown in the inbox preview: the scheduled time, else now.
    sendClock() {
      const date =
        this.schedule_enable && this.mail_schedule
          ? new Date(this.mail_schedule)
          : new Date();
      return isNaN(date) ? "" : date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
    },
    utcClock() {
      if (!this.mail_schedule) return null;
      const date = new Date(this.mail_schedule);
      return isNaN(date)
        ? null
        : date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
    },
    // The saved audience rules of this campaign (Audience tab owns them).
    audienceKey() {
      return this.email ? JSON.stringify(this.email.filter ?? null) : null;
    },
    subjectSamples() {
      const samples = this.$tm("suggestions.shop_email.subject");
      return Array.isArray(samples)
        ? samples
            .map((sample) => (typeof sample === "string" ? sample : this.$rt(sample)))
            .slice(0, 8)
        : [];
    },
    renderUrl() {
      return this.email
        ? window.API.GET_EMAIL_RENDER(this.shop.id, this.email.id)
        : null;
    },
    deliveryChoices() {
      return [
        {
          id: false,
          title: "email_builder.workspace.send_after_approval",
          description: "email_builder.workspace.send_after_approval_help",
          icon: "send",
        },
        {
          id: true,
          title: "email_builder.workspace.schedule_later",
          description: "email_builder.workspace.schedule_later_help",
          icon: "schedule_send",
        },
      ];
    },
    resourceKey() {
      return String(this.shop?.id) + ":" + String(this.email?.id ?? "new");
    },
    hasWriteAccess() {
      return this.canWriteCurrent();
    },
    editorSections() {
      return [
        {
          key: "general",
          icon: "tune",
          title: this.$t("email_builder.workspace.general_title"),
        },
        {
          key: "design",
          icon: "view_quilt",
          title: this.$t("email_builder.workspace.design_title"),
        },
        {
          key: "send",
          icon: "send",
          title: this.$t("email_builder.workspace.send_title"),
        },
      ];
    },
    sectionIndex() {
      return this.editorSections.findIndex(
        (section) => section.key === this.active_section,
      );
    },
    emailStateLabel() {
      if (!this.email) return this.$t("email_builder.workspace.status_new");
      if (this.email.sent) return this.$t("email_builder.workspace.sent");
      if (this.email.approve === "REJECT")
        return this.$t("email_builder.workspace.rejected");
      if (this.email.in_que)
        return this.$t(
          this.email.approve === "ACCEPT"
            ? this.is_before_schedule_time
              ? "email_builder.workspace.schedule"
              : "email_builder.workspace.accepted"
            : "email_builder.workspace.pending",
        );
      return this.$t("email_builder.workspace.status_not_queued");
    },
    emailStateTone() {
      if (
        this.email?.sent ||
        (this.email?.in_que &&
          this.email.approve === "ACCEPT" &&
          !this.is_before_schedule_time)
      )
        return "sd-modern-status__dot--success";
      if (this.email?.approve === "REJECT")
        return "sd-modern-status__dot--error";
      if (this.email?.in_que) return "sd-modern-status__dot--warning";
      return "";
    },
    sendDisabled() {
      if (
        !this.email ||
        !this.hasWriteAccess ||
        this.email.sent ||
        this.busy_save ||
        this.busy_send
      )
        return true;
      if (this.email.in_que) return false; // Cancellation is independent of provider and audience availability.
      return (
        !this.can_edit ||
        !this.service?.enable ||
        !(this.users_count > 0) ||
        this.invalid_schedule ||
        (this.schedule_enable && !this.mail_schedule)
      );
    },
    invalid_schedule() {
      return (
        this.schedule_enable &&
        this.mail_schedule &&
        this.mail_schedule.convertToLocalDate()?.isBeforeToday()
      );
    },

    service_provider() {
      return (
        this.mailService &&
        EmailProviders.find((i) => i.driver === this.mailService.driver)
      );
    },

    // Campaigns go out from the provider's From address (BaseShopMailable::getFromEmail), never a per-campaign one.
    fromAddress() {
      return this.mailService?.from || null;
    },

    editMode() {
      return this.hasEditMode && this.can_edit;
    },

    can_edit() {
      // The server refuses edits while a review request is open, scheduled or sending.
      return (
        this.hasWriteAccess &&
        (!this.email || (!this.email.sent && !this.email.in_que))
      );
    },

    draftSnapshot() {
      return JSON.stringify([
        this.mail_name,
        this.mail_subject,
        this.mail_from,
        this.mail_schedule,
        this.mail_sender_name,
        this.cluster_id,
        this.structure,
      ]);
    },
    isDirty() {
      return (
        !!this.email &&
        this.saved_snapshot !== null &&
        this.saved_snapshot !== this.draftSnapshot
      );
    },
    browserTimeZone() {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    },
    canSendTest() {
      return (
        !!this.email &&
        !this.email.sent &&
        this.hasWriteAccess &&
        !!this.mailService?.enable &&
        typeof window.API?.POST_TEST_EMAIL === "function" &&
        !this.busy_test &&
        !this.busy_save &&
        !this.busy_send
      );
    },
    preflightChecks() {
      const t = (key, params) =>
        this.$t("email_builder.workspace." + key, params);
      const structure = this.structure || {};
      const sections = structure.sections || [];
      const actions = [
        structure.header?.action,
        ...sections.flatMap((section) => section.actions || []),
      ].filter(Boolean);
      const untracked = actions.filter((action) => !action.tracking).length;
      const emptyImages = sections.filter(
        (section) => section.type === "image" && !section.image,
      ).length;
      const providerReady = !!this.mailService?.enable && !!this.service?.enable;
      const subjectReady =
        !!this.mail_subject?.trim() && this.mail_subject.length <= 120;
      const senderReady = !!this.fromAddress;

      const checks = [
        {
          key: "provider",
          state: providerReady ? "ok" : "error",
          title: t("check_provider"),
          detail: providerReady
            ? this.service_provider?.title || t("provider_title")
            : t("check_provider_off"),
        },
        {
          key: "sender",
          // Without a From address the provider's default sender is used, so this only advises.
          state: senderReady ? "ok" : "warning",
          title: t("sender"),
          detail: senderReady ? this.fromAddress : t("check_sender_missing"),
        },
        {
          key: "subject",
          state: !subjectReady
            ? "error"
            : structure.preheader
              ? "ok"
              : "warning",
          title: t("check_subject"),
          detail: !subjectReady
            ? t("check_subject_missing")
            : structure.preheader
              ? t("check_subject_ok")
              : t("check_preheader_missing"),
        },
        {
          key: "audience",
          state:
            this.users_count === null
              ? "pending"
              : this.users_count > 0
                ? "ok"
                : "error",
          title: t("check_audience"),
          detail:
            this.users_count === null
              ? t("check_audience_counting")
              : this.users_count > 0
                ? t("check_audience_ok", { count: this.$n(this.users_count) })
                : t("check_audience_empty"),
        },
        {
          key: "unsubscribe",
          state: "ok",
          title: t("check_unsubscribe"),
          detail: t("check_unsubscribe_ok"),
        },
        {
          key: "links",
          state: untracked ? "warning" : "ok",
          title: t("check_links"),
          detail: untracked
            ? t("check_links_untracked", { count: this.$n(untracked) })
            : actions.length
              ? t("check_links_ok")
              : t("check_links_none"),
        },
        {
          key: "images",
          state: emptyImages ? "warning" : "ok",
          title: t("check_images"),
          detail: emptyImages
            ? t("check_images_empty", { count: this.$n(emptyImages) })
            : t("check_images_ok"),
        },
      ];
      if (this.schedule_enable)
        checks.push({
          key: "schedule",
          state:
            !this.mail_schedule || this.invalid_schedule ? "error" : "ok",
          title: t("check_schedule"),
          detail: !this.mail_schedule
            ? t("check_schedule_missing")
            : this.invalid_schedule
              ? t("invalid_schedule")
              : t("scheduled_for", {
                  date: this.getLocalTimeString(this.mail_schedule),
                }),
        });
      return checks;
    },

    preferences() {
      return this.shop.preferences;
    },
    review_user_id() {
      return this.preferences?.review_id
        ? this.preferences?.review_id
        : this.shop.user_id;
    },
    review_user() {
      return this.preferences?.review_user;
    },

    is_accepted() {
      return this.email?.approve === "ACCEPT";
    },
    is_rejected() {
      return this.email?.approve === "REJECT";
    },
    // Optional reviewer note from the campaign lifecycle (`meta.lifecycle.review_note`).
    reviewNote() {
      const note = this.email?.meta?.lifecycle?.review_note;
      return typeof note === "string" && note.trim() ? note.trim() : null;
    },
    is_pending() {
      return this.email?.approve === "PENDING";
    },

    is_before_schedule_time() {
      return (
        this.email?.schedule_at &&
        this.email.schedule_at.convertToLocalDate().isAfterToday()
      );
    },
  },

  watch: {
    resourceKey() {
      this.request_epoch++;
      this.busy_save = false;
      this.busy_send = false;
      this.busy_html = false;
      this.busy_test = false;
      this.test_sent_to = null;
      this.load_file = false;
      this.show_guide = false;
      this.billing = null;
      this.email_settings = null;
      this.review_context_for = null;
      this.users_count = null;
      this.audience_error = false;
      this.test_sent_at = null;
      if (this.active_section === "send") this.loadReviewContext();
    },
    // Campaign tab routes share one component, so Vue reuses this editor and only
    // `section` changes. The route-leave guard has already settled unsaved edits.
    section(section) {
      if (section) this.active_section = section;
    },
    active_section(section) {
      if (section === "send") this.loadReviewContext();
    },
    // Only Review & send shows the count; Design and Settings never request it.
    audienceKey() {
      if (this.review_context_for === this.resourceKey) this.countAudience();
    },

    schedule_enable(schedule_enable) {
      if (!schedule_enable) this.mail_schedule = null;
    },
  },
  created() {
    if (this.section) this.active_section = this.section;
    if (this.shop.currencies && this.shop.currencies.length)
      this.mail_currency = this.shop.currencies[0];

    if (this.email) {
      this.mail_currency = this.email.currency;
      this.mail_name = this.email.name;
      this.mail_schedule = this.email.schedule_at;
      //  this.structure = this.email.structure;
      this.filter = this.email.filter;
      this.mail_subject = this.email.subject;
      this.mail_from = this.email.from;
      this.cluster_id = this.email.cluster_id;
      this.mail_sender_name = this.email.meta?.sender_name || "";

      this.$emit("update:structure", this.structure);
    } else if (this.initialConfig) {
      this.mail_name = this.initialConfig.name ?? null;
      if (this.shop.currencies?.includes(this.initialConfig.currency))
        this.mail_currency = this.initialConfig.currency;
      this.cluster_id = this.initialConfig.cluster_id ?? null;
    }

    // Load initial fonts:
    if (this.structure) {
      let fonts = [];
      if (this.structure.font_title) fonts.push(this.structure.font_title);
      if (this.structure.font_text) fonts.push(this.structure.font_text);

      this.loaded_fonts = fonts;
      if (fonts.length)
        WebFont.load({
          google: {
            families: fonts,
          },
        });
    }
    this.saved_snapshot = this.draftSnapshot;
    if (this.active_section === "send") this.loadReviewContext();
  },
  mounted() {
    ScrollHelper.scrollToTop(0, "smooth");
    window.addEventListener("keydown", this.onSaveShortcut);
  },

  beforeUnmount() {
    this.request_epoch++;
    window.removeEventListener("keydown", this.onSaveShortcut);
  },
  methods: {
    t(key, params = {}) {
      return this.$t(`email_builder.design.${key}`, params);
    },
    tr(key, params = {}) {
      return this.$t(`email_builder.review.${key}`, params);
    },
    hasRoute(name) {
      return !!this.$router?.hasRoute?.(name);
    },
    // Ctrl/Cmd+S saves the draft from any campaign tab that edits it.
    onSaveShortcut(event) {
      if (
        !(event.ctrlKey || event.metaKey) ||
        event.altKey ||
        event.key?.toLowerCase() !== "s" ||
        !this.email ||
        !this.$el?.isConnected
      )
        return;
      event.preventDefault();
      if (this.can_edit && !this.busy_save && !this.busy_send) this.saveEmail();
    },
    // Replaces the email design with a template; subject, audience and settings stay.
    applyTemplate(id) {
      if (!this.editMode || !this.canWriteCurrent()) return;
      const apply = () => {
        const next = buildEmailTemplate(id, (key, params) => this.$t(key, params));
        if (!next || !this.editMode) return;
        if (this.structure.preheader) next.preheader = this.structure.preheader;
        this.replaceDesign(next);
      };
      if (this.structure.sections?.length || this.structure.header)
        NotificationService.openDangerAlert(
          this.t("replace_title"),
          this.t("replace_message"),
          this.t("replace_accept"),
          apply,
          "primary",
        );
      else apply();
    },
    // Copies the design of another campaign of this shop into this draft.
    async useDesign(emailId) {
      if (!this.editMode || !this.canWriteCurrent()) return;
      const key = this.resourceKey,
        epoch = this.request_epoch,
        shopId = this.shop.id;
      try {
        const { data } = await axios.get(window.API.GET_EMAIL_INFO(shopId, emailId), {
          params: { offset: 0, days: 1 },
        });
        if (!this.isCurrentRequest(key, epoch) || !this.editMode) return;
        if (data.error) return NotificationService.showErrorAlert(null, data.error_msg);
        const structure = data.email?.structure;
        if (String(data.email?.id) !== String(emailId) || !emailIsValidDesign(structure))
          return NotificationService.showErrorAlert(
            null,
            this.$t("email_builder.workspace.template_invalid"),
          );
        NotificationService.openDangerAlert(
          this.t("replace_title"),
          this.t("reuse_message", { name: data.email.name || "E-" + emailId }),
          this.t("replace_accept"),
          () => this.isCurrentRequest(key, epoch) && this.replaceDesign(JSON.parse(JSON.stringify(structure))),
          "primary",
        );
      } catch (error) {
        if (this.isCurrentRequest(key, epoch)) NotificationService.showLaravelError(error);
      }
    },
    replaceDesign(next) {
      const fonts = [next.font_title, next.font_text].filter(Boolean);
      if (fonts.length && typeof WebFont !== "undefined")
        WebFont.load({ google: { families: fonts } });
      this.loaded_fonts = [...new Set([...this.loaded_fonts, ...fonts])];
      this.$emit("update:structure", next);
    },
    formatFee(amount, currency) {
      // A few emails cost under a cent ($0.004): show it instead of "$0.00".
      const tiny = amount > 0 && amount < 0.01;
      try {
        return new Intl.NumberFormat(undefined, {
          style: "currency",
          currency,
          minimumFractionDigits: 2,
          maximumFractionDigits: tiny ? 4 : 2,
        }).format(amount);
      } catch {
        return `${Number(amount).toFixed(2)} ${currency || ""}`.trim();
      }
    },
    // Recipients of the saved audience rules: the same count the send job uses.
    async countAudience() {
      if (!this.email || !this.shop?.id) return;
      const request = ++this.audience_request,
        key = this.resourceKey;
      this.audience_error = false;
      try {
        const { data } = await axios.post(
          window.API.POST_SHOP_AUDIENCE_PREVIEW(this.shop.id),
          { filters: this.email.filter ?? [] },
        );
        if (request !== this.audience_request || key !== this.resourceKey) return;
        if (data.error) throw data.error_msg;
        this.users_count = Number(data.total) || 0;
      } catch (e) {
        if (request !== this.audience_request || key !== this.resourceKey) return;
        this.users_count = null;
        this.audience_error = true;
      }
    },
    // Audience count, reviewer, sender defaults, price, wallet and queue for Review & send; read once per campaign.
    async loadReviewContext() {
      if (!this.email) return;
      if (this.review_context_for === this.resourceKey) {
        // A failed count retries each time Review & send opens again.
        if (this.audience_error) this.countAudience();
        return;
      }
      const key = (this.review_context_for = this.resourceKey),
        shopId = this.shop.id;
      this.countAudience();
      const [settings, billing] = await Promise.allSettled([
        axios.get(window.API.GET_SHOP_EMAIL_MARKETING_SETTINGS(shopId)),
        axios.get(window.API.GET_SHOP_EMAIL_MARKETING_BILLING(shopId)),
      ]);
      if (key !== this.resourceKey) return;
      if (settings.status === "fulfilled" && !settings.value.data?.error)
        this.email_settings = settings.value.data;
      if (billing.status === "fulfilled" && !billing.value.data?.error)
        this.billing = billing.value.data;
    },
    requestReview() {
      if (!this.requestReady) return;
      return this.SaveAndSendMail(true);
    },
    // Approve or reject (the reviewer); the server checks who may decide.
    async reviewAction(action, note) {
      if (!this.email?.in_que || this.busy_review) return;
      const key = this.resourceKey,
        epoch = this.request_epoch,
        shopId = this.shop.id,
        emailId = this.email.id;
      this.busy_review = true;
      try {
        const { data } = await axios.post(
          window.API.POST_EMAIL_REVIEW_ACTION(shopId, emailId),
          { action, note: note?.trim() || null },
        );
        if (!this.isCurrentRequest(key, epoch)) return;
        if (data.error) return NotificationService.showErrorAlert(null, data.error_msg);
        const lifecycle = {
          ...(this.email.meta?.lifecycle || {}),
          reviewed_at: new Date().toISOString(),
          review_note: note?.trim() || null,
        };
        this.$emit("update:email", {
          ...this.email,
          approve: data.approve,
          user_id: data.user?.id ?? this.email.user_id,
          meta: { ...(this.email.meta || {}), lifecycle },
        });
        NotificationService.showSuccessAlert(null, this.$t("email_builder.workspace.updated"));
      } catch (error) {
        if (this.isCurrentRequest(key, epoch)) NotificationService.showLaravelError(error);
      } finally {
        if (this.isCurrentRequest(key, epoch)) this.busy_review = false;
      }
    },
    // Rejected: cancel the request so the draft unlocks, then open Design.
    async editAfterReject() {
      await this.sendMail(false);
      await this.$nextTick();
      if (!this.email?.in_que && this.hasRoute("BPageEmailMarketingDesign"))
        this.$router.push({ name: "BPageEmailMarketingDesign" });
    },
    async requestAgain() {
      await this.sendMail(false);
      await this.$nextTick();
      if (!this.email?.in_que) return this.SaveAndSendMail(true);
    },
    // Personalize: types a merge tag where the cursor is, in the email or the subject.
    insertTag(tag) {
      const el = document.activeElement;
      const editable =
        el &&
        this.$el?.contains(el) &&
        (el.isContentEditable || el.tagName === "INPUT" || el.tagName === "TEXTAREA");
      if (
        !this.editMode ||
        !editable ||
        !document.execCommand("insertText", false, `{{${tag}}}`)
      )
        NotificationService.showWarningAlert(null, this.t("tag_cursor"));
    },
    canWriteCurrent() {
      return (
        !!this.shop?.id &&
        typeof this.readShopAccess === "function" &&
        this.readShopAccess(ShopPermissionRegions.MARKETING.code) &&
        typeof this.writeShopAccess === "function" &&
        this.writeShopAccess(ShopPermissionRegions.MARKETING.code)
      );
    },
    isCurrentRequest(key, epoch) {
      return this.resourceKey === key && this.request_epoch === epoch;
    },
    downloadHtml() {
      if (
        !this.email ||
        this.busy_html ||
        !this.readShopAccess(ShopPermissionRegions.MARKETING.code)
      )
        return;
      const key = this.resourceKey,
        epoch = this.request_epoch;
      this.busy_html = true;
      axios
        .get(window.API.GET_EMAIL_RENDER(this.shop.id, this.email.id))
        .then(({ data }) => {
          if (
            !this.isCurrentRequest(key, epoch) ||
            !this.readShopAccess(ShopPermissionRegions.MARKETING.code)
          )
            return;
          if (!data.error)
            FileHelper.DownloadText(
              this.email.name + ".html",
              data,
              "data:html/plain;charset=utf-8,",
            );
          else NotificationService.showErrorAlert(null, data.error_msg);
        })
        .catch((err) => {
          if (
            this.isCurrentRequest(key, epoch) &&
            this.readShopAccess(ShopPermissionRegions.MARKETING.code)
          )
            NotificationService.showErrorAlert(null, err);
        })

        .finally(() => {
          if (this.isCurrentRequest(key, epoch)) this.busy_html = false;
        });
    },
    showLoadFile() {
      if (!this.editMode || !this.canWriteCurrent()) return;
      this.load_file = true;
    },
    loadFileTemplate(event) {
      if (!event || !this.editMode || !this.canWriteCurrent()) return;
      const key = this.resourceKey,
        epoch = this.request_epoch;
      FileHelper.LoadFile(event)
        .then((json) => {
          if (
            !this.isCurrentRequest(key, epoch) ||
            !this.editMode ||
            !this.canWriteCurrent()
          )
            return;
          if (!emailIsValidDesign(json)) {
            NotificationService.showErrorAlert(
              null,
              this.$t("email_builder.workspace.template_invalid"),
            );
            return;
          }
          this.$emit("update:structure", json);
        })
        .catch((err) => {
          if (
            this.isCurrentRequest(key, epoch) &&
            this.editMode &&
            this.canWriteCurrent()
          )
            NotificationService.showErrorAlert(null, err);
        });
    },

    async validate() {
      const result = await this.$refs.form?.validate();
      if (
        !result?.valid ||
        !this.mail_name?.trim() ||
        (!this.email && !this.shop.currencies?.includes(this.mail_currency))
      ) {
        // A single-tab editor cannot switch sections; the name lives on Settings.
        if (this.section)
          NotificationService.showErrorAlert(
            null,
            this.$t("email_builder.workspace.name_required"),
          );
        else this.active_section = "general";
        return false;
      }
      return true;
    },

    async saveEmail(callback = null) {
      if (
        !this.canWriteCurrent() ||
        this.email?.sent ||
        this.busy_save ||
        this.busy_send
      )
        return false;
      this.busy_save = true;
      const key = this.resourceKey,
        epoch = this.request_epoch,
        shopId = this.shop.id,
        emailId = this.email?.id;
      try {
        if (
          !(await this.validate()) ||
          !this.isCurrentRequest(key, epoch) ||
          !this.canWriteCurrent() ||
          this.email?.sent
        )
          return false;
        const pack = {
          currency: this.email?.currency || this.mail_currency,
          name: this.mail_name,
          schedule_at: this.mail_schedule,
          structure: this.structure,
          // The Audience tab saves the rules of an existing campaign.
          ...(emailId ? {} : { filter: this.filter }),
          sender_name: this.mail_sender_name?.trim() || null,
          subject: this.mail_subject,
          from: this.mail_from,
          cluster_id: this.cluster_id,
        };
        const snapshot = this.draftSnapshot;
        const { data } = emailId
          ? await axios.put(window.API.PUT_UPDATE_EMAIL(shopId, emailId), pack)
          : await axios.post(window.API.POST_CREATE_EMAIL(shopId), pack);
        if (!this.isCurrentRequest(key, epoch) || !this.canWriteCurrent())
          return false;
        if (data.error) {
          NotificationService.showErrorAlert(null, data.error_msg);
          return false;
        }
        if (
          !data.email?.id ||
          (emailId && String(data.email.id) !== String(emailId)) ||
          (data.email.shop_id != null &&
            String(data.email.shop_id) !== String(shopId))
        )
          return false;
        NotificationService.showSuccessAlert(
          null,
          this.$t("email_builder.workspace.saved"),
        );
        this.saved_snapshot = snapshot;
        if (!emailId) {
          this.$router.push({
            name: "BPageEmailMarketingEdit",
            params: { shop_id: shopId, email_id: data.email.id },
          });
          return true;
        }
        this.$emit("update:email", this.MergeObjects(this.email, data.email));
        if (
          callback &&
          this.isCurrentRequest(key, epoch) &&
          this.canWriteCurrent() &&
          !this.email?.sent
        )
          await callback();
        return true;
      } catch (error) {
        if (this.isCurrentRequest(key, epoch) && this.canWriteCurrent())
          NotificationService.showLaravelError(error);
        return false;
      } finally {
        if (this.isCurrentRequest(key, epoch)) this.busy_save = false;
      }
    },
    async SaveAndSendMail(send) {
      if (
        !this.email ||
        !this.canWriteCurrent() ||
        this.email.sent ||
        this.busy_save ||
        this.busy_send
      )
        return;
      if (!send) {
        if (this.email.in_que) return this.sendMail(false);
        return;
      }
      if (this.sendDisabled || this.email.in_que) return;
      const key = this.resourceKey,
        epoch = this.request_epoch;
      const validation = await this.$refs.send_form?.validate();
      if (
        !validation?.valid ||
        !this.isCurrentRequest(key, epoch) ||
        !this.canWriteCurrent() ||
        this.sendDisabled
      )
        return;
      // Force save if send clicked; approval remains a separate server-reviewed operation.
      return this.saveEmail(() => this.sendMail(true));
    },
    async sendMail(send) {
      if (
        !this.email ||
        !this.canWriteCurrent() ||
        this.email.sent ||
        this.busy_send ||
        (send && this.email.in_que) ||
        (!send && !this.email.in_que)
      )
        return;
      if (
        send &&
        (!this.service?.enable ||
          !(this.users_count > 0) ||
          this.invalid_schedule ||
          (this.schedule_enable && !this.mail_schedule))
      )
        return;
      this.busy_send = true;
      const key = this.resourceKey,
        epoch = this.request_epoch,
        shopId = this.shop.id,
        emailId = this.email.id;
      try {
        const { data } = await axios.post(
          send
            ? window.API.POST_SEND_EMAIL(shopId, emailId)
            : window.API.POST_CANCEL_EMAIL(shopId, emailId),
        );
        if (!this.isCurrentRequest(key, epoch) || !this.canWriteCurrent())
          return;
        if (data.error) {
          NotificationService.showErrorAlert(null, data.error_msg);
          return;
        }
        if (
          !data.email ||
          String(data.email.id) !== String(emailId) ||
          (data.email.shop_id != null &&
            String(data.email.shop_id) !== String(shopId))
        )
          return;
        this.$emit("update:email", this.MergeObjects(this.email, data.email));
        NotificationService.showSuccessAlert(
          null,
          this.$t("email_builder.workspace.updated"),
        );
      } catch (error) {
        if (this.isCurrentRequest(key, epoch) && this.canWriteCurrent())
          NotificationService.showLaravelError(error);
      } finally {
        if (this.isCurrentRequest(key, epoch)) this.busy_send = false;
      }
    },

    // Sends the saved campaign to the signed-in user's own address; unsaved edits are saved first.
    async sendTest() {
      if (!this.canSendTest || !this.canWriteCurrent()) return;
      if (this.isDirty && this.can_edit)
        return this.saveEmail(() => this.requestTestEmail());
      return this.requestTestEmail();
    },
    async requestTestEmail() {
      const key = this.resourceKey,
        epoch = this.request_epoch,
        shopId = this.shop.id,
        emailId = this.email.id;
      this.busy_test = true;
      this.test_sent_to = null;
      try {
        const { data } = await axios.post(
          window.API.POST_TEST_EMAIL(shopId, emailId),
        );
        if (!this.isCurrentRequest(key, epoch)) return;
        if (data.error) {
          NotificationService.showErrorAlert(null, data.error_msg);
          return;
        }
        this.test_sent_to = data.to || null;
        this.test_sent_at = new Date().toISOString();
        NotificationService.showSuccessAlert(
          null,
          this.$t("email_builder.workspace.test_sent", {
            email: data.to || "",
          }),
        );
      } catch (error) {
        if (this.isCurrentRequest(key, epoch))
          NotificationService.showLaravelError(error);
      } finally {
        if (this.isCurrentRequest(key, epoch)) this.busy_test = false;
      }
    },
    // Restores the last loaded or saved draft (used when leaving a tab without saving).
    discardChanges() {
      if (!this.isDirty) return;
      const [name, subject, from, schedule, sender_name, cluster_id, structure] =
        JSON.parse(this.saved_snapshot);
      this.mail_name = name;
      this.mail_subject = subject;
      this.mail_from = from;
      this.mail_schedule = schedule;
      this.mail_sender_name = sender_name;
      this.cluster_id = cluster_id;
      this.$emit("update:structure", structure);
    },

    //---------------------------------------

    downloadJson() {
      if (
        !this.email ||
        !this.readShopAccess(ShopPermissionRegions.MARKETING.code)
      )
        return;
      FileHelper.DownloadText(
        this.email.name + ".smail",
        JSON.stringify(this.structure, null, 4),
      );
    },
  },
};
</script>

<style lang="scss" scoped>
.b-email-editor {
  padding: 34px 32px 38px;
  position: relative;
  color: rgb(var(--v-theme-on-surface));
  &__content {
    max-width: 1040px;
    width: 100%;
    min-width: 0;
    margin: auto;
  }
  &__page-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 20px;
    margin-block-end: 25px;
  }
  .sd-modern-title {
    align-items: flex-start;
    gap: 12px;
  }
  .sd-modern-title > .v-icon {
    margin-block-start: 5px;
  }
  .sd-modern-title-text {
    font-size: 18px;
    font-weight: 500;
    line-height: 27px;
    letter-spacing: 0;
    margin: 0;
  }
  .sd-modern-subtitle {
    font-size: 13px;
    font-weight: 400;
    line-height: 21px;
    margin: 5px 0 0;
    overflow-wrap: anywhere;
  }
  .sd-modern-button {
    font-size: 13px;
    line-height: 20px;
  }
  .sd-modern-eyebrow {
    font-size: 10px;
    font-weight: 400;
    line-height: 16px;
    letter-spacing: 0.8px;
  }
  .sd-modern-status--plain {
    font-size: 11px;
    line-height: 18px;
    white-space: nowrap;
    padding-block-start: 4px;
  }
  &__layout {
    display: grid;
    grid-template-columns: 155px minmax(0, 1fr);
    gap: 25px;
    align-items: start;
  }
  // A single campaign tab: the resource header owns navigation, so no rail.
  &--tab &__layout {
    grid-template-columns: minmax(0, 1fr);
  }
  &--wide &__content {
    max-width: 1360px;
  }
  &__nav {
    display: grid;
    gap: 6px;
    padding: 4px 2px;
  }
  &__nav .sd-modern-section-nav__item {
    font-size: 12px;
    line-height: 19px;
    padding: 12px;
    gap: 11px;
    min-height: 43px;
    text-align: start;
  }
  &__nav-help {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 19px 10px 0;
    margin: 0;
    font-size: 11px;
    line-height: 18px;
    color: var(--sd-modern-muted);
    > .v-icon {
      margin-block-start: 2px;
    }
  }
  &__workspace {
    min-width: 0;
  }
  &__panel.sd-modern-widget {
    padding: 27px;
    border-radius: 18px;
    font-size: 13px;
    line-height: 21px;
    min-width: 0;
  }
  .sd-modern-header {
    align-items: flex-start;
    flex-wrap: nowrap;
    gap: 16px;
    margin-block-end: 25px;
  }
  .sd-modern-header > div:first-child {
    min-width: 0;
  }
  .sd-modern-header > .sd-modern-actions {
    flex-shrink: 0;
  }
  &__fields {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
    gap: 25px 23px;
  }
  &__field-full {
    grid-column: 1/-1;
    min-width: 0;
  }
  &__fields.b-email-editor__send-fields {
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
  }
  &__sender :deep(.v-text-field__suffix) {
    align-self: stretch;
    align-items: center;
    padding-block: 28px 8px;
    font-size: 13px;
    line-height: 24px;
  }
  &__fields > :deep(.v-input),
  &__fields > :deep(.v-select) {
    min-width: 0;
  }
  &__fields :deep(.v-field__input),
  &__fields :deep(.v-field__field) {
    font-size: 13px;
    line-height: 20px;
  }
  &__fields :deep(.v-label) {
    font-size: 12px;
    line-height: 19px;
  }
  &__fields :deep(.v-messages) {
    font-size: 11px;
    line-height: 18px;
  }
  &__fields :deep(.v-input__details) {
    padding-inline: 0;
  }
  &__fields :deep(.u-smart-suggestion) {
    margin-block-start: 7px;
  }
  &__inactive {
    opacity: 0.6;
  }
  &__currency-field :deep(.-flag) {
    width: 18px;
    margin: 0 !important;
  }
  &__currency-field :deep(.imc) {
    width: 18px;
    min-width: 18px;
  }
  &__actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 15px;
    flex-wrap: wrap;
    border-block-start: 1px solid var(--sd-modern-border);
    padding-block-start: 21px;
    margin-block-start: 27px;
    > span {
      font-size: 11px;
      line-height: 18px;
      color: var(--sd-modern-muted);
      flex: 1;
      min-width: 120px;
    }
    > div {
      flex: 1;
      min-width: 200px;
    }
  }
  &__readonly {
    margin-block-end: 18px;
    font-size: 12px;
    line-height: 20px;
    align-items: flex-start;
    p {
      margin: 0;
    }
    p + p {
      margin-block-start: 4px;
    }
  }
  &__review-note {
    overflow-wrap: anywhere;
    white-space: pre-line;
  }
  &__design .sd-modern-header {
    flex-wrap: wrap;
    margin-block-end: 16px;
  }
  &__design .sd-modern-button--inline {
    font-size: 12px;
    line-height: 20px;
    min-height: 32px;
  }
  .s-drop-zone {
    padding: 20px 15px;
    border: 1px dashed var(--sd-modern-border);
    overflow: visible;
  }
  // ── Design tab: page head, inbox strip, blocks · email · inspector ──
  &__design {
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-width: 0;
  }
  &__inbox-strip.sd-modern-widget {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 12px 24px;
    padding: 14px 20px;
  }
  &__from {
    display: flex;
    flex-direction: column;
    flex: 0 1 230px;
    min-width: 0;
    > span {
      font-size: 12px;
      line-height: 17px;
      color: var(--sd-modern-muted);
    }
    > bdi {
      display: block;
      min-height: 38px;
      line-height: 38px;
      font-size: 14px;
      border-block-end: 1px solid var(--sd-modern-border);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    > a {
      margin-block-start: 5px;
      font-size: 12px;
      line-height: 17px;
      color: rgb(var(--v-theme-primary));
      text-decoration: none;
    }
  }
  &__strip-subject {
    flex: 1.3 1 300px;
    min-width: 0;
  }
  &__strip-preheader {
    flex: 1 1 260px;
    min-width: 0;
  }
  &__design-note {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    margin: 0;
    font-size: 12px;
    line-height: 17px;
    color: var(--sd-modern-muted);
    > .v-icon {
      margin-block-start: 1px;
    }
  }
  &__kbd {
    margin-inline-start: 8px;
    padding: 1px 6px;
    border-radius: 5px;
    background: rgba(255, 255, 255, 0.2);
    font-size: 11px;
    line-height: 16px;
    font-weight: 500;
  }
  &__file-menu {
    width: 330px;
    max-width: calc(100vw - 24px);
  }
  &__file-tip {
    margin: 4px 12px 6px;
    padding-block-start: 8px;
    border-block-start: 1px solid var(--sd-modern-border);
    font-size: 12px;
    line-height: 17px;
    color: var(--sd-modern-muted);
  }
  // ── Review & send: two columns of cards, then the request bar ──
  &__review {
    display: flex;
    flex-direction: column;
    gap: 20px;
    min-width: 0;
  }
  &__review-grid {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 20px;
  }
  &__review-col {
    display: flex;
    flex-direction: column;
    gap: 20px;
    flex: 1.35 1 420px;
    min-width: 0;
    &--side {
      flex: 1 1 300px;
    }
  }
  &__review-row {
    display: flex;
    flex-wrap: wrap;
    gap: 16px 20px;
  }
  &__review-name {
    flex: 1 1 180px;
    min-width: 0;
  }
  &__review-address {
    flex: 1 1 220px;
    min-width: 0;
  }
  &__review-field {
    margin-block-start: 16px;
  }
  &__chips {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin-block-start: 6px;
    > button {
      max-width: 100%;
      min-height: 24px;
      padding: 2px 8px;
      border: 0;
      border-radius: 4px;
      background: rgba(var(--v-theme-on-surface), 0.05);
      color: inherit;
      font: 400 12px/18px inherit;
      text-align: start;
      cursor: pointer;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
      &:hover,
      &:focus-visible {
        background: rgba(var(--v-theme-primary), 0.1);
      }
    }
  }
  &__review-test {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px 16px;
    > .v-input {
      flex: 1 1 240px;
      min-width: 0;
    }
  }
  &__review-small {
    margin: 8px 0 0;
    font-size: 12px;
    line-height: 17px;
    color: var(--sd-modern-muted);
  }
  &__review-done {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 12px 0 0;
    font-size: 13px;
    line-height: 19px;
  }
  &__request.sd-modern-widget {
    position: sticky;
    bottom: 12px;
    z-index: 2;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px 20px;
    padding: 14px 20px;
    box-shadow:
      0 -1px 0 var(--sd-modern-border),
      0 8px 24px rgba(22, 24, 29, 0.08);
    > div {
      display: flex;
      flex-direction: column;
      flex: 1 1 300px;
      min-width: 0;
    }
    strong {
      font-size: 15px;
      font-weight: 600;
      line-height: 22px;
    }
    span {
      font-size: 12px;
      line-height: 17px;
      color: var(--sd-modern-muted);
      font-variant-numeric: tabular-nums;
    }
  }
  &__group .sd-modern-title-text,
  &__timing {
    margin-block-start: 16px;
  }
  &__timing :deep(> .rounded-card > .pp) {
    padding: 16px 13px !important;
  }
  &__schedule-field {
    margin-block-start: 20px;
  }
  &__provider .v-avatar,
  &__reviewer .v-avatar {
    flex: 0 0 32px;
    min-width: 32px;
    width: 32px;
    height: 32px;
    aspect-ratio: 1;
  }
  &__reviewer {
    display: flex;
    align-items: center;
    gap: 9px;
    flex-wrap: wrap;
    margin-block: 18px;
    > .b-email-editor__reviewer-copy {
      flex: 1;
      min-width: 0;
      font-size: 12px;
      line-height: 19px;
      > span,
      > strong {
        display: block;
        font-weight: 400;
      }
      overflow-wrap: anywhere;
    }
    small {
      display: block;
      color: var(--sd-modern-muted);
      font-size: 11px;
      line-height: 18px;
      overflow-wrap: anywhere;
    }
  }
  &__section-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 17px 2px 0;
    > span {
      font-size: 11px;
      line-height: 18px;
      color: var(--sd-modern-muted);
      text-align: center;
    }
    .sd-modern-button {
      font-size: 12px;
      line-height: 20px;
      min-height: 32px;
    }
  }
  @media (max-width: 760px) {
    padding: 25px 20px 28px;
    &__layout {
      grid-template-columns: 1fr;
      gap: 17px;
    }
    &__nav {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    &__nav .sd-modern-section-nav__item {
      flex: 1;
      min-width: 100px;
      justify-content: center;
      white-space: normal;
      padding: 10px;
    }
    &__nav-help {
      display: none;
    }
    &__page-header {
      margin-block-end: 16px;
    }
    &__panel.sd-modern-widget {
      padding: 24px;
    }
    &__audience :deep(.b-customers-filter-design-modern__handle),
    &__audience
      :deep(.b-customers-filter-design-modern__row > .sd-modern-info-button) {
      grid-column: 3;
      grid-row: 1;
    }
  }
  @media (max-width: 510px) {
    padding: 22px 12px;
    &__page-header {
      flex-wrap: wrap;
      gap: 9px;
    }
    &__panel.sd-modern-widget {
      padding: 20px;
      border-radius: 15px;
    }
    &__fields,
    &__reviewer {
      display: grid;
      grid-template-columns: 32px minmax(0, 1fr);
      > .sd-modern-button {
        grid-column: 2;
        justify-self: start;
      }
    }
    &__fields :deep(.v-field.v-field--variant-underlined .v-field__input) {
      font-size: 16px;
    }
    .s-drop-zone {
      padding: 9px;
    }
    &__actions > .sd-modern-button {
      margin-inline-start: auto;
    }
    &__section-footer > span {
      font-size: 10px;
    }
  }
  @media (pointer: coarse) {
    &__nav .sd-modern-section-nav__item,
    &__design .sd-modern-button--inline,
    &__section-footer .sd-modern-button {
      min-height: 44px;
    }
    &__block-toolbar .sd-modern-icon-button,
    &__audience
      :deep(.b-customers-filter-design-modern__actions .sd-modern-icon-button) {
      width: 44px;
      height: 44px;
      min-width: 44px;
      min-height: 44px;
    }
  }
}
.b-email-editor-dialog.sd-modern-widget {
  padding: 24px;
  border-radius: 18px;
  font-size: 13px;
  line-height: 21px;
  .sd-modern-title-text {
    font-size: 18px;
    font-weight: 500;
    line-height: 27px;
  }
  .sd-modern-subtitle {
    font-size: 13px;
    line-height: 21px;
  }
  .sd-modern-header {
    align-items: flex-start;
  }
  .b-email-editor-dialog__steps {
    margin-block: 20px;
    padding-inline-start: 22px;
    li {
      margin-block: 13px;
    }
  }
}
</style>
