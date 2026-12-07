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

<template xmlns:v-slot="http://www.w3.org/1999/XSL/Transform">
  <div v-bind="$attrs">
    <u-loading-progress
      v-if="busy || busy_delete"
      :color="busy_delete ? 'red' : undefined"
    ></u-loading-progress>
    <template v-if="!useModernTimeline">
    <div class="widget-buttons">
      <v-btn
        :disabled="show_add"
        color="primary"
        size="x-large"
        variant="text"
        @click="show_add = true"
      >
        <v-icon start>fa:fas fa-sticky-note</v-icon>
        <div>
          {{ $t("global.commons.add_note") }}
          <div class="small mt-1">
            {{ $t("order_timeline.add_note_subtitle") }}
          </div>
        </div>
      </v-btn>
    </div>

    <v-expand-transition>
      <div v-if="show_add" class="px-3 py-2">
        <u-text-mention-input
          v-model="message"
          v-model:mentions="mentions"
          :label="$t('order_timeline.message_input')"
          :shop-id="shop.id"
          auto-grow
          class="mb-2"
        ></u-text-mention-input>

        <v-expand-transition>
          <u-dense-circles-users
            v-if="mentions && mentions.users"
            :ids="mentions.users"
            :size="32"
          ></u-dense-circles-users>
        </v-expand-transition>

        <div class="widget-buttons">
          <v-btn size="x-large" variant="text" @click="show_add = false">
            <v-icon start>close</v-icon>
            {{ $t("global.actions.cancel") }}
          </v-btn>
          <v-btn
            :loading="saving"
            color="primary"
            size="x-large"
            variant="elevated"
            @click="addNewNote()"
          >
            <v-icon class="me-1">add_box</v-icon>
            {{ $t("global.actions.add") }}
          </v-btn>
        </div>
      </div>
    </v-expand-transition>

    <div class="position-relative">
      <u-arrow   v-if="$vuetify.display.mdAndUp" direction="up" class="position-absolute op-0-2" style="top:0;bottom: 0;right: -48px" :top-label="$t('global.commons.new')" :bottom-label="$t('global.commons.old')"></u-arrow>


      <v-fade-transition
        class="bg-transparent"
        group
        hide-on-leave
        tag="v-list"
        two-line
      >
        <template v-for="(item, i) in timelines" :key="item.id">
          <div
            :class="{
            'bg-light': item.pin,
            '': !item.pin,
            disabled: busy_delete === item.id,
          }"
          >
            <v-fade-transition hide-on-leave>
              <div
                v-if="getTimelineStatus(item.type).editable && item.editing"
                key="x1"
                class="px-3 py-2"
              >
                <u-text-mention-input
                  v-model="item.data.message"
                  :label="$t('order_timeline.message_input')"
                  auto-grow
                  class="mb-2"
                  outlined
                ></u-text-mention-input>

                <v-row justify="end" no-gutters>
                  <v-btn
                    :loading="busy_edit === item"
                    class="m-1"
                    color="primary"
                    size="small"
                    variant="flat"
                    @click="editNote(item)"
                  >
                    <v-icon class="me-1" size="small">save</v-icon>
                    {{ $t("global.actions.save") }}
                  </v-btn>
                  <v-btn
                    class="m-1"
                    size="small"
                    variant="outlined"
                    @click="showEdit(item, false)"
                  >
                    <v-icon class="me-1" size="small">close</v-icon>
                    {{ $t("global.actions.cancel") }}
                  </v-btn>
                </v-row>
              </div>

              <v-list-item
                v-else
                key="x2"
                :class="{ 'row-hover': isEmail(item) }"
                :style="{
                'animation-delay': 100 + i * 50 + 'ms',
                cursor: isEmail(item) ? undefined : 'initial',
              }"
                class="fadeInUp -timeline-list-item"
                lines="two"
                @click.stop="isEmail(item) ? clickItem(item) : undefined"
              >
                <template v-slot:prepend>
                  <v-avatar
                    :class="!item.pin && getTimelineStatus(item.type).iclass"
                    :color="
                    item.pin ? '#607D8B' : getTimelineStatus(item.type).color
                  "
                    :style="{ 'animation-delay': 350 + i * 50 + 'ms' }"
                    class="zoomIn p-1"
                    size="42"
                  >
                    <v-avatar color="#fff" size="36">
                      <!-- 1. Custom image url -->
                      <v-img
                        v-if="item.data && item.data.image"
                        :src="item.data.image"
                        cover
                      />
                      <!-- 2. Icon -->
                      <v-icon v-else size="small">
                        {{
                          item.pin
                            ? "fa:fas fa-thumbtack"
                            : getTimelineStatus(item.type).icon
                        }}
                      </v-icon>
                    </v-avatar>
                  </v-avatar>
                </template>

                <template v-slot:title>
                  <v-list-item-title
                    class="text-wrap mb-2 html-style overflow-visible"
                    v-html="getTimelineTitleHtml(item)"
                  ></v-list-item-title>
                </template>

                <!-- ---------------------- Payment object (in data) ----------------- -->

                <v-list-item-subtitle
                  v-if="item.data.payment && isObject(item.data.payment)"
                  style=" word-break: break-word; /* For most modern browsers */
  overflow-wrap: break-word; /* Ensures compatibility */
  white-space: normal; /* Allows the text to wrap */"
                >
                  <u-price
                    :amount="item.data.payment.amount"
                    :currency="item.data.payment.currency"
                  ></u-price>

                  <span v-if="item.data.payment.gateway?.name" class="d-inline-flex align-center ga-1 ms-2">
                    <img v-if="item.data.payment.gateway.icon" :src="getShopImagePath(item.data.payment.gateway.icon)" alt="" width="16" height="16" />
                    <v-icon v-else size="16" aria-hidden="true">payments</v-icon>
                    <bdi>{{ item.data.payment.gateway.name }}</bdi>
                  </span>
                  <template v-if="item.data.payment.message != null">
                    <v-icon class="mx-2">trending_flat</v-icon>
                    <span class="text-subtitle-2">{{ item.data.payment.message }}</span>
                  </template>
                </v-list-item-subtitle>

                <v-list-item-subtitle
                  class="text-muted"
                  style="display: contents"
                >
                  <div class="d-flex align-center py-1">
                    <v-chip
                      v-if="item.by"
                      class="overflow-visible me-2"
                      color="#fff"
                      size="small"
                      variant="flat"
                    >
                      <v-avatar class="hover-scale" start>
                        <v-img :src="getUserAvatar(item.by.id)" />
                      </v-avatar>
                      {{ item.by.name }}
                    </v-chip>

                    <span class="d-none d-sm-inline-block">{{
                        getLocalTimeString(item.created_at)
                      }}</span>
                    <span class="mx-2 font-weight-bold">{{
                        getFromNowString(item.created_at)
                      }}</span>
                  </div>

                  <span class="flex-grow-1">
                  <!-- ---------------------- Delivery person / service Icon ----------------- -->
                  <img
                    v-if="
                      item.data &&
                      (item.data.delivery_user_id || item.data.delivery_user_id)
                    "
                    class="mx-2"
                    height="16"
                    src="../../../assets/icons/wire.svg"
                    width="16"
                  />
                  <v-avatar
                    v-if="item.data && item.data.delivery_service_id"
                    class="mx-1 hover-scale"
                    size="18"
                    tile
                  >
                    <v-img
                      :src="
                        DeliveryServiceHelper.GetDeliveryServiceIconById(
                          item.data.delivery_service_id,
                        )
                      "
                    />
                  </v-avatar>

                  <v-avatar
                    v-if="item.data && item.data.delivery_user_id"
                    class="mx-1 hover-scale"
                    size="18"
                  >
                    <v-img :src="getUserAvatar(item.data.delivery_user_id)" />
                  </v-avatar>
                    <!------------------------------------------------------------------------------->

                    <!-- ---------------------- Item ----------------- -->
                  <div
                    v-if="item.data && item.data.old && item.data.new"
                    class="mt-2 pt-2 border-top-dashed"
                  >
                    <div>
                      <v-icon color="red" size="small">close</v-icon>
                      <small>{{ $t("global.commons.old") }}:</small>
                      <b>{{ MapHelper.GenerateFullAddressFromMapInfo(item.data.old) }}</b>
                      <u-map-geo-button
                        v-if="item.data.old && item.data.old.location"
                        :icon="true"
                        :location="item.data.old.location"
                        class="ma-1"
                        small
                      ></u-map-geo-button>
                    </div>
                    <div class="mt-2">
                      <v-icon color="green" size="small">check</v-icon>
                      <small>{{ $t("global.commons.new") }}:</small>
                      <b>{{ MapHelper.GenerateFullAddressFromMapInfo(item.data.new) }}</b>
                      <u-map-geo-button
                        v-if="item.data.new && item.data.new.location"
                        :icon="true"
                        :location="item.data.new.location"
                        class="ma-1"
                        small
                      ></u-map-geo-button>
                    </div>
                  </div>
                </span>
                </v-list-item-subtitle>

                <template v-slot:append>
                  <v-list-item-action style="min-width: 36px">
                    <u-smart-menu
                      v-if="getTimelineStatus(item.type).editable"
                      :items="[
                      {
                        icon: 'push_pin',
                        title: item.pin
                          ? $t('order_timeline.unpin_action')
                          : $t('order_timeline.pin_action'),
                        click: () => togglePinItem(item),
                      },
                      {
                        icon: 'edit_note',
                        title: $t('global.actions.edit'),
                        click: () => showEdit(item, true),
                      },

                      {
                        icon: 'delete_outline',
                        title: $t('global.actions.delete'),
                        click: () => showDeleteNoteDialog(item),
                      },
                    ]"
                      icon="more_horiz"
                    >
                    </u-smart-menu>

                    <v-btn
                      v-if="
                      isEmail(item) &&
                      (item.data.can_resend || item.data.resend)
                    "
                      :class="{ disabled: !!item.data.resend }"
                      :loading="busy_resend === item.id"
                      class="m-1"
                      color="primary"
                      size="small"
                      variant="flat"
                      @click.stop="resendEmail(item)"
                    >
                      <v-icon start>send</v-icon>
                      {{
                        item.data.resend
                          ? getLocalTimeStringSmall(item.data.resend)
                          : $t("global.actions.resend")
                      }}
                    </v-btn>

                    <!-- Connect -->
                    <v-img
                      v-if="item.data && item.data.connect_id"
                      :src="getConnectIcon(item.data.connect_id)"
                      class="m-1"
                      height="24"
                      width="24"
                    ></v-img>
                  </v-list-item-action>
                </template>
              </v-list-item>
            </v-fade-transition>
          </div>
          <hr
            v-if="i < timelines.length - 1"
            :style="{
            'animation-delay': 500 + i * 50 + 'ms',
            cursor: isEmail(item) ? undefined : 'initial',
          }"
            class="ma-0 fadeIn"
          />
        </template>
      </v-fade-transition>
    </div>
    </template>
    <b-order-timeline-grouped
      v-else
      :shop="shop"
      :order="order"
      :order-type="timelineOrderType"
      :timelines="timelines"
      :get-title="getTimelineTitleHtml"
      :busy="busy"
      :failed="load_error"
      :busy-edit="busy_edit"
      :busy-delete="busy_delete"
      :busy-resend="busy_resend"
      :show-add="show_add"
      @add-note="show_add = true"
      @preview="clickItem"
      @resend="resendEmail"
      @edit="showEdit($event, true)"
      @save="editNote"
      @cancel-edit="showEdit($event, false)"
      @pin="togglePinItem"
      @delete="showDeleteNoteDialog"
      @retry="fetchTimeline"
    >
      <template #composer>
        <div v-if="show_add" class="b-order-timeline__composer text-start">
          <u-text-mention-input
            v-model="message"
            v-model:mentions="mentions"
            :label="$t('order_timeline.message_input')"
            :shop-id="shop.id"
            modern
            auto-grow
          />
          <u-dense-circles-users
            v-if="mentions && mentions.users"
            :ids="mentions.users"
            :size="32"
            class="mt-3"
          />
          <div class="b-order-timeline__composer-actions">
            <span class="b-order-timeline__note-count">{{ $t('order_timeline.modern.note_length', { count: noteLength, max: 1024 }) }}</span>
            <v-btn
              class="sd-modern-button sd-modern-button--compact"
              variant="outlined"
              :disabled="saving"
              @click="show_add = false"
            >
              <v-icon start size="18">close</v-icon>
              {{ $t('global.actions.cancel') }}
            </v-btn>
            <v-btn
              class="sd-modern-button sd-modern-button--compact sd-modern-button--primary"
              color="primary"
              variant="elevated"
              :loading="saving"
              :disabled="!message.trim() || noteLength > 1024"
              @click="addNewNote"
            >
              <v-icon start size="18">add</v-icon>
              {{ $t('global.commons.add_note') }}
            </v-btn>
          </div>
        </div>
      </template>
    </b-order-timeline-grouped>
  </div>

  <!-- ----------------------- Email Preview Dialog ----------------------------- -->

  <v-dialog
    v-model="show_email"
    :fullscreen="!useModernTimeline"
    :max-width="useModernTimeline ? 960 : undefined"
    scrollable
    transition="dialog-bottom-transition"
    :aria-label="useModernTimeline ? $t('order_timeline.modern.preview_email') : undefined"
  >
    <v-card class="text-start" :class="{ 'sd-modern-widget': useModernTimeline, 'b-order-timeline-email--modern': useModernTimeline }">
      <v-card-title class="b-order-timeline-email__title">
        <v-icon class="me-2">{{ useModernTimeline ? 'mail_outline' : 'fa:fas fa-envelope' }}</v-icon>
        <span v-html="email_title"></span>
      </v-card-title>

      <u-loading-ellipsis v-if="busy_email" css-mode light></u-loading-ellipsis>
      <v-card-text>
        <div v-if="useModernTimeline" class="sd-modern-notice mb-4">
          <v-icon size="18" aria-hidden="true">info_outline</v-icon>
          <span>{{ $t('order_timeline.modern.preview_help') }}</span>
        </div>
        <div
          :class="useModernTimeline ? 'b-order-timeline-email__preview' : 'widget-box -large mb-5 min-height-60vh'"
          v-html="email_html"
        ></div>
      </v-card-text>

      <v-card-actions>
        <div :class="useModernTimeline ? 'b-order-timeline-email__actions' : 'widget-buttons'">
          <v-btn
            :size="useModernTimeline ? undefined : 'x-large'"
            :class="useModernTimeline ? 'sd-modern-button' : undefined"
            variant="text"
            @click="show_email = false"
          >
            <v-icon start>close</v-icon>
            {{ $t("global.actions.close") }}
          </v-btn>

          <v-btn
            :size="useModernTimeline ? undefined : 'x-large'"
            :class="useModernTimeline ? 'sd-modern-button' : undefined"
            :disabled="useModernTimeline && (busy_email || !email_html)"
            variant="text"
            @click="copyToClipboard(email_html)"
          >
            <v-icon start>{{ useModernTimeline ? 'content_copy' : 'fa:fab fa-html5' }}</v-icon>
            {{ $t("order_timeline.copy_html") }}
          </v-btn>
        </div>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script lang="ts">
import UTextMentionInput from "../../../ui/text/mention-input/UTextMentionInput.vue";
import UDenseCirclesUsers from "../../../ui/dense-circles/users/UDenseCirclesUsers.vue";
import { ShopTransportations } from "@selldone/core-js/enums/logistic/ShopTransportations.ts";
import { Reactions } from "@selldone/core-js/enums/support/Reactions.ts";
import { Brands } from "@selldone/core-js/enums/social/Brands.ts";
import UMapGeoButton from "../../../ui/map/geo-button/UMapGeoButton.vue";
import TimelineStatus from "@selldone/core-js/enums/timeline/TimelineStatus.ts";
import USmartMenu from "../../../ui/smart/menu/USmartMenu.vue";
import { TimelineEmailType } from "@selldone/core-js/enums/timeline/TimelineEmailType.ts";
import {
  CampaignLink,
  Club,
  DeliveryServiceHelper, MapHelper,
  Order,
} from "@selldone/core-js";
import ULoadingEllipsis from "@selldone/components-vue/ui/loading/ellipsis/ULoadingEllipsis.vue";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import MapMixin from "@selldone/components-vue/mixin/map/MapMixin.ts";

import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import UArrow from "@selldone/components-vue/ui/arrow/UArrow.vue";
import BOrderTimelineGrouped from "./BOrderTimelineGrouped.vue";

export default {
  name: "BOrderTimeline",
  mixins: [DateMixin, MapMixin],

  components: {
    BOrderTimelineGrouped,
    UArrow,
    ULoadingEllipsis,
    USmartMenu,
    UMapGeoButton,
    UDenseCirclesUsers,
    UTextMentionInput,
  },
  props: {
    modern: {
      type: Boolean,
      default: false,
    },
    orderType: {
      type: String,
      default: null,
    },
    shop: {
      require: true,
      type: Object,
    },
    order: {
      require: true,
      type: Object,
    },
    isPhysical: {
      require: false,
      type: Boolean,
      default: false,
    },
    isVirtual: {
      require: false,
      type: Boolean,
      default: false,
    },
    isFile: {
      require: false,
      type: Boolean,
      default: false,
    },
    isService: {
      require: false,
      type: Boolean,
      default: false,
    },
    isPos: {
      require: false,
      type: Boolean,
      default: false,
    },
    isDropShopping: {
      require: false,
      type: Boolean,
      default: false,
    },
    isAvocado: {
      type: Boolean,
      default: false,
    },
    isHyper: {
      type: Boolean,
      default: false,
    },

    vendor: {
      /*🟢 Vendor Panel 🟢*/ require: false,
      type: Object,
    },
  },
  data: function () {
    return {
      show_add: false,
      message: "",
      saving: false,
      busy_edit: null,

      timelines: [],

      mentions: {},

      busy_resend: null,
      // Email view:
      show_email: false,
      busy_email: true,
      email_html: null,
      email_title: null,

      busy: false,
      load_error: false,
      busy_delete: false,
    };
  },
  computed: {
    useModernTimeline() {
      return this.modern;
    },
    noteLength() {
      return Array.from(this.message || "").length;
    },
    timelineOrderType() {
      const type = this.orderType || this.order?.type;
      if (typeof type === "string" && ["physical", "virtual", "file", "service", "subscription", "pos", "fulfillment", "avocado", "hyper"].includes(type.toLowerCase())) {
        return type.toLowerCase();
      }
      if (this.isPhysical) return "physical";
      if (this.isVirtual) return "virtual";
      if (this.isFile) return "file";
      if (this.isService) return "service";
      if (this.isPos) return "pos";
      if (this.isDropShopping) return "fulfillment";
      if (this.isAvocado) return "avocado";
      if (this.isHyper) return "hyper";
      return "physical";
    },
    MapHelper() {
      return MapHelper
    },
    DeliveryServiceHelper() {
      return DeliveryServiceHelper;
    },
    IS_VENDOR_PANEL() {
      /*🟢 Vendor Panel 🟢*/
      return (
        this.$route.params.vendor_id &&
        this.$route.matched.some((record) => record.meta.vendor)
      );
    },

    base_url() {
      if (this.IS_VENDOR_PANEL) {
        /*🟢 Vendor Panel 🟢*/
        return this.isPhysical
          ? window.VAPI.GET_VENDOR_ORDER_TIMELINE(
            this.vendor.id,
            "physical",
            this.order.id, // Vendor order ID
          )
          : this.isVirtual
            ? window.VAPI.GET_VENDOR_ORDER_TIMELINE(
              this.vendor.id,
              "virtual",
              this.order.id, // Vendor order ID
            )
            : this.isFile
              ? window.VAPI.GET_VENDOR_ORDER_TIMELINE(
                this.vendor.id,
                "file",
                this.order.id, // Vendor order ID
              )
              : this.isService
                ? window.VAPI.GET_VENDOR_ORDER_TIMELINE(
                  this.vendor.id,
                  "service",
                  this.order.id, // Vendor order ID
                )
                : null;
      }

      return this.isPhysical
        ? window.API.GET_ORDER_TIMELINE(this.shop.id, "physical", this.order.id)
        : this.isVirtual
          ? window.API.GET_ORDER_TIMELINE(
            this.shop.id,
            "virtual",
            this.order.id,
          )
          : this.isFile
            ? window.API.GET_ORDER_TIMELINE(this.shop.id, "file", this.order.id)
            : this.isService
              ? window.API.GET_ORDER_TIMELINE(
                this.shop.id,
                "service",
                this.order.id,
              )
              : this.isPos
                ? window.API.GET_ORDER_TIMELINE(
                  this.shop.id,
                  "pos",
                  this.order.id,
                )
                : this.isDropShopping
                  ? window.API.GET_ORDER_TIMELINE(
                    this.shop.id,
                    "dropshipping",
                    this.order.id,
                  )
                  : this.isAvocado
                    ? window.API.GET_ORDER_TIMELINE(
                      this.shop.id,
                      "avocado",
                      this.order.id,
                    )
                    : this.isHyper
                      ? window.API.GET_ORDER_TIMELINE(
                        this.shop.id,
                        "hyper",
                        this.order.id,
                      )
                      : null;
    },
  },

  watch: {},
  created() {
    this.fetchTimeline();
  },
  mounted() {},
  unmounted() {},
  methods: {
    getTimelineTitleHtml(item) {
      const status = this.getTimelineStatus(item.type);
      const titleText =
        item.type === "note"
          ? ""
          : status.text
            ? this.$t(
              status.text,

              /*Interpretation of reject order reason*/
              ["reject-order-clear", "reject-order"].includes(item.type)
                ? this.getRejectReasonData(item)
                : item.data,
            )
            : item.type;
      const messageText = item.data?.message
        ? this.compileMarkdown(String(item.data.message))
        : "";

      const titleHtml = titleText ? this.smartBeautify(titleText) : "";
      const messageHtml = messageText ? this.smartBeautify(messageText) : "";

      if (!titleHtml) return messageHtml;
      if (!messageHtml) return titleHtml;
      if (
        this.normalizeTimelineTitle(titleHtml) ===
        this.normalizeTimelineTitle(messageHtml)
      ) {
        return titleHtml;
      }

      return `${titleHtml} ${messageHtml}`;
    },

    normalizeTimelineTitle(html) {
      return String(html)
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();
    },

    getConnectIcon(connect_id: string | number) {
      return window.CDN.GET_CONNECT_ICON(connect_id);
    },

    //------------------------------------- Emails -------------------------------------

    isEmail(item) {
      return item.type.startsWith("email-"); // Can click emails to show preview
    },

    clickItem(item) {
      if (
        item.type === TimelineEmailType.EMAIL_BUY ||
        item.type === TimelineEmailType.EMAIL_PAYMENT ||
        item.type === TimelineEmailType.EMAIL_VENDOR ||
        item.type === TimelineEmailType.EMAIL_UPDATE
      ) {
        this.showEmailView(item);
      }
    },

    showEmailView(item) {
      /*🟢 Vendor Panel 🟢*/
      /* In vendor panel maybe some email be visible to vendor! if (this.IS_VENDOR_PANEL) {
          NotificationService.showWarningAlert(null, "Not supported for vendor!");
          return;
        }*/

      this.show_email = true;
      this.busy_email = true;
      this.email_html = null;
      this.email_title = this.$t(`timeline.${item.type}`, item.data);

      axios
        .get(
          this.IS_VENDOR_PANEL
            ? window.VAPI.GET_MY_VENDOR_ORDER_EMAIL_PREVIEW(
              this.vendor.id,
              this.order.id,
              item.type,
            )
            : window.API.GET_ORDER_EMAIL_PREVIEW(
              this.shop.id,
              this.order.id,
              item.type,
            ),
          {
            params: {
              timeline_id: item.id, // Needs for vendor order email preview. An order can multiple vendor orders.
            },
          },
        )
        .then(({ data }) => {
          if (data.error) {
            return NotificationService.showErrorAlert(null, data.error_msg);
          }

          this.email_html = data;
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
          this.show_email = false;
        })
        .finally(() => {
          this.busy_email = false;
        });
    },

    resendEmail(item) {
      if (this.IS_VENDOR_PANEL) {
        /*🟢 Vendor Panel 🟢*/
        NotificationService.showWarningAlert(null, "Not supported for vendor!");
        return;
      }
      NotificationService.openDangerAlert(
        this.$t("order_timeline.resend_dialog.title"),
        this.$t("order_timeline.resend_dialog.message"),
        this.$t("order_timeline.resend_dialog.action"),
        () => {
          this.busy_resend = item.id;

          axios
            .post(window.API.POST_ORDER_RESEND_EMAIL(this.shop.id, item.id))
            .then(({ data }) => {
              if (!data.error) {
                NotificationService.showSuccessAlert(
                  null,
                  this.$t("order_timeline.resend_dialog.success"),
                );
                this.AddOrUpdateItemByID(this.timelines, data.timeline);
              } else {
                NotificationService.showErrorAlert(null, data.error_msg);
              }
            })
            .catch((error) => {
              NotificationService.showLaravelError(error);
            })
            .finally(() => {
              this.busy_resend = null;
            });
        },
      );
    },

    //-----------------------------------------------------------------------------------------

    noMatchFound() {
      console.log("No matches found!");
    },
    append() {
      let kv = Math.random().toString(36).slice(2);
      this.options.values.push({
        key: kv,
        value: kv,
      });
    },

    showEdit(item, show) {
      item.editing = show;
      this.resortItems();
    },

    fetchTimeline() {
      this.busy = true;
      this.load_error = false;

      axios
        .get(this.base_url)
        .then(({ data }) => {
          if (data.error) {
            this.load_error = true;
            NotificationService.showErrorAlert(null, data.error_msg);
          } else {
            this.timelines = data.timelines;
            this.resortItems();
          }
        })
        .catch((error) => {
          this.load_error = true;
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy = false;
        });
    },
    addNewNote() {
      if (this.saving) return;
      this.saving = true;
      axios
        .post(this.base_url, {
          message: this.message,
          mentions: this.mentions,
        })
        .then(({ data }) => {
          if (data.error) {
            return NotificationService.showErrorAlert(null, data.error_msg);
          }

          this.AddOrUpdateItemByID(this.timelines, data.timeline, "id", false);
          this.resortItems();
          NotificationService.showSuccessAlert(
            null,
            this.$t("order_timeline.notifications.add_note_success"),
          );
          this.message = "";
          this.show_add = false;
          this.mentions = {};
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.saving = false;
        });
    },
    editNote(timeline) {
      this.busy_edit = timeline;

      axios
        .put(`${this.base_url}/${timeline.id}`, {
          message: timeline.data.message,
          pin: timeline.pin,
        })
        .then(({ data }) => {
          if (data.error) {
            return NotificationService.showErrorAlert(null, data.error_msg);
          }

          this.AddOrUpdateItemByID(this.timelines, data.timeline);
          this.resortItems();
          NotificationService.showSuccessAlert(
            null,
            this.$t("order_timeline.notifications.edit_note_success"),
          );
          timeline.editing = false;
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_edit = null;
        });
    },
    deleteNote(timeline) {
      this.busy_delete = timeline.id;

      axios
        .delete(`${this.base_url}/${timeline.id}`)
        .then(({ data }) => {
          if (data.error) {
            return NotificationService.showErrorAlert(null, data.error_msg);
          }

          this.DeleteItemByID(this.timelines, data.id);
          this.resortItems();
          NotificationService.showSuccessAlert(
            null,
            this.$t("order_timeline.notifications.delete_note_success"),
          );
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_delete = null;
        });
    },

    showDeleteNoteDialog(timeline) {
      NotificationService.openDangerAlert(
        this.$t("order_timeline.delete_dialog.title"),
        this.$t("order_timeline.delete_dialog.message"),
        this.$t("order_timeline.delete_dialog.action"),
        () => {
          this.deleteNote(timeline);
        },
      );
    },

    getTimelineStatus(code) {
      return TimelineStatus[code] ? TimelineStatus[code] : {};
    },

    togglePinItem(item) {
      item.pin = !item.pin;
      this.editNote(item);
    },

    resortItems() {
      let pins = [];
      let unpins = [];

      this.timelines.forEach((item) => {
        if (item.pin) pins.push(item);
        else unpins.push(item);
      });

      this.timelines = pins.concat(unpins);
    },

    compileMarkdown(message) {
      // eslint-disable-next-line no-useless-escape
      let regexItalic = /\_\_(\S(.*?\S)?)\_\_/gm;
      let regexBold = /\*\*(\S(.*?\S)?)\*\*/gm;
      message = message.replace(regexBold, "<strong>$1</strong>");
      message = message.replace(regexItalic, "<i>$1</i>");

      return message;
    },

    smartBeautify(html) {
      if (!html) return "";
      let out = html;

      const repos = [
        ShopTransportations,
        Reactions,
        Brands,
        CampaignLink.Medium,
        Club.Levels,
      ];

      repos.forEach((obj) => {
        const list = Array.isArray(obj) ? obj : Object.values(obj);
        list.forEach((it) => {
          const _image = it.image || it.src || it.icon;
          if (!_image) return;

          if (it.code) {
            out = out.replace(
              " " + it.code + " ",
              `<img class="mx-1" width="16" height="16" src="${_image}" title="${this.$t(it.name || it.code)}">`,
            );
          } else if (it.name)
            out = out.replace(
              " " + it.name + " ",
              `<img class="mx-1" width="16" height="16" src="${_image}" title="${this.$t(it.name)}">`,
            );
        });
      });

      // Replace connect OS:
      out = out.replace(
        " Connect OS",
        ` <b>Connect</b> <span class="text-gradient bg-desert-hump">OS</span>`,
      );

      return out;
    },

    getRejectReasonData(item: any) {
      const rejectObj = Order.RejectReasons[item.data?.reject_code];

      if (rejectObj) {
        // Convert reject reason code to a human-readable note.
        return {
          reject_code: `<b>${this.$t(rejectObj.title)}</b>`,
        };
      }

      return item.data;
    },
  },
};
</script>

<style lang="scss" scoped>
.b-order-timeline__composer-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 8px;
  margin-block-start: 14px;
}

.b-order-timeline__note-count {
  margin-inline-end: auto;
  font-size: 11px;
  line-height: 17px;
  color: var(--sd-modern-muted);
  font-variant-numeric: tabular-nums;
}

.b-order-timeline-email--modern.v-card {
  padding: 0;
  border-radius: 16px;

  .b-order-timeline-email__title {
    display: flex;
    align-items: center;
    white-space: normal;
    font-family: inherit;
    font-size: 17px;
    font-weight: 500;
    line-height: 24px;
    padding: 18px 20px;
    border-bottom: 1px solid var(--sd-modern-border);
  }

  .b-order-timeline-email__preview {
    overflow-wrap: anywhere;
  }

  .b-order-timeline-email__actions {
    width: 100%;
    display: flex;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 8px;
    padding: 8px 12px;
  }
}

.-timeline-list-item {
  padding-top: 0;
  padding-bottom: 0;

  ::v-deep(.v-list-item__content) {
    padding-top: 8px;
    padding-bottom: 8px;
    overflow: visible;
  }
}
</style>
