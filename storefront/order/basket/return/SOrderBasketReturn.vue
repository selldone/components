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
  <!-- ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ List > Return Requests ⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬⬬ -->

  <div v-if="modern && !isRolePanel" class="s-order-return-review">
    <article
      v-for="{ item, state, reason, elapsed, attachments, acceptPrimary } in reviewRequests"
      :key="item.id"
      :aria-current="isSelectedBasketItemReturn(item) ? 'true' : undefined"
      :aria-labelledby="'return-request-' + item.return_request.id"
      class="sd-modern-widget s-order-return-review__card"
    >
      <header class="s-order-return-review__item">
        <div class="s-order-return-review__product">
          <v-avatar class="s-order-return-review__thumbnail no-inv" rounded="lg" size="46">
            <v-img v-if="item.product_id" :src="getProductImage(item.product_id)" alt="" />
            <v-icon v-else aria-hidden="true">inventory_2</v-icon>
          </v-avatar>
          <div class="s-order-return-review__product-copy">
            <div class="s-order-return-review__product-title">
              <h2>{{ item.product?.title || item.product?.title_en || "—" }}</h2>
              <v-icon v-if="item.product?.original" :aria-label="$t('global.commons.original')" role="img" size="16">verified</v-icon>
              <v-icon v-if="item.product?.warranty" :aria-label="$t('global.commons.warranty')" role="img" size="16">verified_user</v-icon>
            </div>
            <p v-if="item.product?.title && item.product?.title_en && item.product.title_en !== item.product.title">
              {{ item.product.title_en }}
            </p>
            <variant-item-view-micro
              v-if="item.variant"
              :product-variant="item.variant"
              class="s-order-return-review__variant"
            />
          </div>
        </div>
        <div class="s-order-return-review__identity">
          <bdi :id="'return-request-' + item.return_request.id" class="s-order-return-review__reference">
            RR-{{ item.return_request.id }}
          </bdi>
          <span class="sd-modern-status sd-modern-status--plain" role="status">
            <span v-if="state.dot" :class="state.dot" class="sd-modern-status__dot" aria-hidden="true" />
            {{ state.name ? $t(state.name) : item.return_request.state || "—" }}
          </span>
        </div>
      </header>

      <div class="s-order-return-review__content">
        <div class="s-order-return-review__reason">
          <section>
            <h3>{{ $t("global.basket_return_request_view.review.reason") }}</h3>
            <p class="s-order-return-review__reason-value">{{ reason ? $t(reason) : "—" }}</p>
          </section>
          <section v-if="item.return_request.note">
            <h3>{{ $t("global.basket_return_request_view.review.note") }}</h3>
            <p class="s-order-return-review__note">{{ item.return_request.note }}</p>
          </section>
          <section>
            <h3>{{ $t("global.commons.attachments") }}</h3>
            <div v-if="attachments.length" class="s-order-return-review__attachments">
              <a
                v-for="attachment in attachments"
                :key="attachment.icon"
                :href="attachment.href"
                class="sd-modern-button sd-modern-button--compact s-order-return-review__attachment"
                rel="noopener noreferrer"
                target="_blank"
              >
                <span class="s-order-return-review__file">
                  <v-img
                    v-if="attachment.icon === 'image'"
                    :src="attachment.href"
                    alt=""
                    cover
                    class="no-inv"
                  />
                  <v-icon v-else size="16" aria-hidden="true">{{ attachment.icon }}</v-icon>
                </span>
                {{ $t(attachment.label) }}
                <v-icon size="14" aria-hidden="true">north_east</v-icon>
              </a>
            </div>
            <p v-else class="s-order-return-review__muted">
              {{ $t("global.basket_return_request_view.review.no_attachments") }}
            </p>
          </section>
        </div>

        <section class="s-order-return-review__facts">
          <h3>{{ $t("global.basket_return_request_view.review.details") }}</h3>
          <dl>
            <div class="s-order-return-review__quantity">
              <dt>{{ $t("global.basket_return_request_view.review.quantity") }}</dt>
              <dd>{{ $t("global.basket_return_request_view.review.quantity_value", Number(item.return_request.count)) }}</dd>
            </div>
            <div>
              <dt>{{ $t("global.commons.delivered") }}</dt>
              <dd>{{ getLocalTimeStringSmall(basket.delivery_at) || "—" }}</dd>
            </div>
            <div>
              <dt>{{ $t("global.basket_return_request_view.review.requested") }}</dt>
              <dd>{{ getLocalTimeStringSmall(item.return_request.created_at) || "—" }}</dd>
              <dd v-if="elapsed" class="s-order-return-review__muted">
                {{ $t("global.basket_return_request_view.review.elapsed", { time: elapsed }) }}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      <footer v-if="canManage" class="s-order-return-review__decision">
        <div class="sd-modern-notice sd-modern-notice--plain s-order-return-review__guidance">
          <v-icon aria-hidden="true" size="16">info_outline</v-icon>
          <p class="sd-modern-notice__content">{{ $t("global.basket_return_request_view.review.guidance") }}</p>
        </div>
        <div class="s-order-return-review__actions">
          <v-btn
            :color="!busy_item && item.return_request.state !== 'Rejected' ? 'error' : undefined"
            :disabled="!!busy_item || item.return_request.state === 'Rejected'"
            :loading="busy_item === 'Rejected' + item.id"
            class="sd-modern-button"
            prepend-icon="close"
            variant="outlined"
            @click="updateReturnState(item, 'Rejected')"
          >
            {{ $t("global.basket_return_request_view.reject_by_admin_action") }}
          </v-btn>
          <v-btn
            :class="{ 'sd-modern-button--x-large': acceptPrimary }"
            :color="acceptPrimary ? 'primary' : undefined"
            :disabled="!!busy_item || item.return_request.state === 'Accepted'"
            :loading="busy_item === 'Accepted' + item.id"
            :size="acceptPrimary ? 'x-large' : undefined"
            :variant="acceptPrimary ? 'flat' : 'outlined'"
            class="sd-modern-button"
            prepend-icon="check"
            @click="updateReturnState(item, 'Accepted')"
          >
            {{ $t("global.basket_return_request_view.accept_by_admin_action") }}
          </v-btn>
        </div>
      </footer>
    </article>

    <section v-if="reviewRequests?.length === 0" class="sd-modern-widget s-order-return-review__empty">
      <v-icon size="20" aria-hidden="true">inventory_2</v-icon>
      <h2>{{ $t("global.basket_return_request_view.review.empty_title") }}</h2>
      <p>{{ $t("global.basket_return_request_view.review.empty_description") }}</p>
    </section>
  </div>

  <div v-else :class="{ 's-order-return--modern': modern }">
    <div
      v-for="item in itemsHasReturnRequest"
      :key="item.id"
      :class="{ 'selected-item': isSelectedBasketItemReturn(item) }"
      class="return-request-frame"
    >
      <div class="float-end small p-2 not-selectable text-center">
        <h1>RR-{{ item.return_request.id }}</h1>

        <i class="fas fa-exchange-alt" />
        {{ $t("global.basket_return_request_view.title") }}

        <i
          v-if="isSelectedBasketItemReturn(item)"
          class="fas fa-circle text-success mx-1"
        />
      </div>
      <div class="frame-container">
        <div class="title-bar">
          <circle-image
            :size="48"
            :src="getProductImage(item.product_id)"
            class="image"
          />
          <b class="m-0 pt-1"
            >{{ item.product.title }}

            <i v-if="item.product.original" class="fas fa-certificate" />
            <i v-if="item.product.warranty" class="fas fa-shield-alt mx-2" />
          </b>
          <p class="small text-muted m-0">
            {{ item.product.title_en }}
          </p>
        </div>
        <variant-item-view-micro
          v-if="item.variant"
          :product-variant="item.variant"
          class="variant"
        />

        <u-text-value-dashed>
          <template v-slot:label>
            {{ $t("global.basket_return_request_view.delivery_date") }}
          </template>
          {{ getLocalTimeString(basket.delivery_at) }}
        </u-text-value-dashed>

        <u-text-value-dashed>
          <template v-slot:label>
            {{ $t("global.basket_return_request_view.return_date") }}
          </template>

          {{ getLocalTimeString(item.return_request.created_at) }}
          <span
            class="font-weight-bold ms-4"
            title="The time between receiving and returning the order by customer."
            ><i class="fas fa-history" />
            {{
              getFromOtherTimeString(
                item.return_request.created_at,
                basket.delivery_at,
              )
            }}</span
          >
        </u-text-value-dashed>

        <u-text-value-dashed>
          <template v-slot:label>
            {{ $t("global.basket_return_request_view.items_count") }}
          </template>
          <b> {{ item.return_request.count }}</b>
          {{ $t("global.basket_return_request_view.items_count_unit") }}
        </u-text-value-dashed>

        <u-text-value-dashed>
          <template v-slot:label>
            {{ $t("global.basket_return_request_view.reason") }}
          </template>
          <b>
            {{
              $t(
                getReturnBasketItemReasonObject(item.return_request.reason)
                  .title,
              )
            }}
          </b>
        </u-text-value-dashed>

        <u-text-value-dashed>
          <template v-slot:label>
            {{ $t("global.basket_return_request_view.description") }}
          </template>
          <b> {{ item.return_request.note }}</b>
        </u-text-value-dashed>

        <u-text-value-dashed>
          <template v-slot:label>
            {{ $t("global.basket_return_request_view.status") }}
          </template>
          <b class="state-badge ms-2">
            {{
              $t(getReturnRequestStateObject(item.return_request.state).name)
            }}
            <v-icon
              :color="
                getReturnRequestStateObject(item.return_request.state).color
              "
              class="me-2"
              size="small"
              >{{ getReturnRequestStateObject(item.return_request.state).icon }}
            </v-icon>
          </b>
        </u-text-value-dashed>
      </div>

      <div
        class="d-flex justify-space-around align-items-center text-center attachment-container"
      >
        <div>
          <a
            :class="{ disabled: !getImagePath(item.return_request) }"
            :href="getImagePath(item.return_request)"
            target="_blank"
            rel="noopener noreferrer"
          >
            <circle-image
              v-if="getImagePath(item.return_request)"
              :size="48"
              :src="getImagePath(item.return_request)"
              class="ma-auto"
            />
            <v-img
              v-else
              :height="48"
              :src="require('../../../../assets/icons/camera.svg')"
              :width="48"
              class="ma-auto"
            />

            <p class="m-2">
              {{
                getImagePath(item.return_request)
                  ? $t("global.basket_return_request_view.download_image")
                  : $t("global.not_exist")
              }}
              <v-icon v-if="modern && getImagePath(item.return_request)" size="14" class="ms-1" aria-hidden="true">north_east</v-icon>
            </p>
          </a>
        </div>

        <div>
          <a
            :class="{ disabled: !getVideoPath(item.return_request) }"
            :href="getVideoPath(item.return_request)"
            target="_blank"
            rel="noopener noreferrer"
          >
            <v-img
              :height="48"
              :src="require('../../../../assets/icons/film.svg')"
              :width="48"
              class="ma-auto"
            />
            <p class="m-2">
              {{
                getVideoPath(item.return_request)
                  ? $t("global.basket_return_request_view.download_film")
                  : $t("global.not_exist")
              }}
              <v-icon v-if="modern && getVideoPath(item.return_request)" size="14" class="ms-1" aria-hidden="true">north_east</v-icon>
            </p>
          </a>
        </div>
        <div>
          <a
            :class="{ disabled: !getVoicePath(item.return_request) }"
            :href="getVoicePath(item.return_request)"
            target="_blank"
            rel="noopener noreferrer"
          >
            <v-img
              :height="48"
              :src="require('../../../../assets/icons/voice.svg')"
              :width="48"
              class="ma-auto"
            />
            <p class="m-2">
              {{
                getVoicePath(item.return_request)
                  ? $t("global.basket_return_request_view.download_voice")
                  : $t("global.not_exist")
              }}
              <v-icon v-if="modern && getVoicePath(item.return_request)" size="14" class="ms-1" aria-hidden="true">north_east</v-icon>
            </p>
          </a>
        </div>
      </div>

      <div v-if="canManage" class="admin">
        <div class="widget-buttons">
          <v-btn
            :disabled="!!busy_item || item.return_request.state === 'Accepted'"
            :class="{ 'sd-modern-button': modern, 'sd-modern-button--x-large': modern && item.return_request.state !== 'Accepted' }"
            :loading="busy_item === 'Accepted' + item.id"
            :color="modern ? item.return_request.state !== 'Accepted' ? 'primary' : undefined : '#388E3C'"
            :size="modern && item.return_request.state === 'Accepted' ? undefined : 'x-large'"
            :variant="modern && item.return_request.state === 'Accepted' ? 'outlined' : 'flat'"
            @click="updateReturnState(item, 'Accepted')"
          >
            <v-icon start>check</v-icon>
            {{ $t("global.basket_return_request_view.accept_by_admin_action") }}
          </v-btn>

          <v-btn
            :disabled="!!busy_item || item.return_request.state === 'Rejected'"
            :class="{ 'sd-modern-button': modern }"
            :loading="busy_item === 'Rejected' + item.id"
            :color="modern ? undefined : '#D32F2F'"
            :size="modern ? undefined : 'x-large'"
            :variant="modern ? 'outlined' : 'flat'"
            @click="updateReturnState(item, 'Rejected')"
          >
            <v-icon start>close</v-icon>
            {{ $t("global.basket_return_request_view.reject_by_admin_action") }}
          </v-btn>
        </div>

        <p class="text-start mt-3">
          <i class="fas fa-exclamation-triangle ms-1" />
          {{ $t("global.basket_return_request_view.message_for_admin") }}
        </p>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

import CircleImage from "../../../../ui/image/CircleImage.vue";
import VariantItemViewMicro from "../../../../storefront/product/variant/VariantItemViewMicro.vue";
import UTextValueDashed from "../../../../ui/text/value-dashed/UTextValueDashed.vue";
import { BasketItemReturn } from "@selldone/core-js";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import OrderMixin from "@selldone/components-vue/mixin/order/OrderMixin.ts";
import { ShopRoles } from "@selldone/core-js/enums/staff/ShopRoles";

const reviewStatusDots = {
  Pending: "sd-modern-status__dot--warning",
  Accepted: "sd-modern-status__dot--success",
  Rejected: "sd-modern-status__dot--error",
};

export default {
  name: "SOrderBasketReturn",
  mixins: [DateMixin, OrderMixin],
  components: {
    UTextValueDashed,
    VariantItemViewMicro,
    CircleImage,
  },
  emits: ['busy', 'updated'],

  props: {
    modern: { type: Boolean, default: false },
    basket: {
      required: true,
      type: Object,
    },

    isAdmin: {
      required: false,
      type: Boolean,
      default: false,
    },

    // ----- Role -----
    isRolePanel: {
      required: false,
      type: Boolean,
      default: false,
    },
    role: {},
  },

  data: function () {
    return {
      busy_item: null,
      request_version: 0,
    };
  },
  computed: {
    canManage() {
      return this.isRolePanel
        ? this.role?.level === ShopRoles.PhysicalOrdersSupport.code && this.role.accepted === true
        : this.isAdmin;
    },
    itemsHasReturnRequest() {
      if (!this.basket || !this.basket.items) return null;
      return this.basket.items.filter((item) => {
        return !!item.return_request;
      });
    },
    reviewRequests() {
      return this.itemsHasReturnRequest?.map((item) => {
        const request = item.return_request;
        const delivery = this.basket.delivery_at;
        return {
          item,
          state: {
            name: this.getReturnRequestStateObject(request.state).name,
            dot: reviewStatusDots[request.state],
          },
          reason: this.getReturnBasketItemReasonObject(request.reason).title,
          elapsed: delivery && request.created_at &&
            Number.isFinite(Date.parse(delivery)) && Number.isFinite(Date.parse(request.created_at))
            ? this.getFromOtherTimeString(request.created_at, delivery)
            : "",
          acceptPrimary: request.state === "Pending" && !this.busy_item,
          attachments: [
            { icon: "image", href: this.getImagePath(request), label: "global.basket_return_request_view.download_image" },
            { icon: "videocam", href: this.getVideoPath(request), label: "global.basket_return_request_view.download_film" },
            { icon: "mic", href: this.getVoicePath(request), label: "global.basket_return_request_view.download_voice" },
          ].filter((attachment) => attachment.href),
        };
      });
    },
  },

  watch: {},
  created() {},
  beforeUnmount() {
    this.request_version++;
  },

  methods: {
    isSelectedBasketItemReturn(item) {
      return Number(this.$route.query.return_id) === item.return_request.id;
    },

    getReturnRequestStateObject(state) {
      let out = BasketItemReturn.States[state];
      return out ? out : {};
    },

    getReturnBasketItemReasonObject(code) {
      let out = BasketItemReturn.Reason.physical.find(
        (item) => item.value === code,
      );
      return out ? out : {};
    },

    getShopFileTempPath(file_name: string) {
      return window.CDN.GET_SHOP_TEMP_FILE_PATH(file_name);
    },

    getImagePath(return_request) {
      if (return_request && return_request.image)
        return this.getShopFileTempPath(return_request.image);
      return null;
    },

    getVideoPath(return_request) {
      if (return_request && return_request.video)
        return this.getShopFileTempPath(return_request.video);
      return null;
    },
    getVoicePath(return_request) {
      if (return_request && return_request.voice)
        return this.getShopFileTempPath(return_request.voice);
      return null;
    },

    updateReturnState(item, state) {
      // A role may only decide a return belonging to the currently displayed basket.
      if (!this.canManage || this.busy_item || !['Accepted', 'Rejected'].includes(state) ||
        !this.basket?.items?.includes(item) || !item.return_request || item.return_request.state === state) return;
      const basket = this.basket, roleId = this.role?.id;
      const requestVersion = ++this.request_version;
      this.busy_item = state + item.id;
      this.$emit('busy', true);

      let url = null;
      if (!this.isRolePanel && this.isAdmin) {
        url = window.API.POST_UPDATE_RETURN_REQUEST_STATE(
          this.$route.params.shop_id,
          this.$route.params.basket_id,
          item.id,
        );
      } else if (this.isRolePanel) {
        url = window.API.POST_MY_ROLE_TASK_ACTION(
          this.role.id,
          this.basket.id,
          "return-request",
        );
      }

      return axios
        .post(url, {
          state: state,
          item_id: item.id, // Use by role controller (server)
        })
        .then(({ data }) => {
          if (requestVersion !== this.request_version || basket !== this.basket || !this.basket.items.includes(item) || (this.isRolePanel && (roleId !== this.role?.id || !this.canManage))) return;
          if (data.error) {
            NotificationService.showErrorAlert(null, data.error_msg);
          } else {
            NotificationService.showSuccessAlert(
              null,
              this.$t(
                "global.basket_return_request_view.notifications.update_status_success",
              ),
            );
            item.return_request = data.return_request;
            this.$emit('updated', item);
          }
        })
        .catch((error) => {
          if (requestVersion === this.request_version && basket === this.basket && this.basket.items.includes(item) && (!this.isRolePanel || (roleId === this.role?.id && this.canManage)))
            NotificationService.showLaravelError(error);
        })
        .finally(() => {
          if (requestVersion !== this.request_version) return;
          this.busy_item = null;
          this.$emit('busy', false);
        });
    },
  },
};
</script>

<style lang="scss" scoped>
.s-order-return-review {
  display: grid;
  gap: 18px;

  h2,
  h3,
  p,
  dl,
  dd {
    margin: 0;
  }

  h2 {
    font-size: 16px;
    font-weight: 600;
    line-height: 22px;
  }

  h3 {
    font-size: 12px;
    font-weight: 600;
    line-height: 18px;
  }

  &__card {
    padding: 0;
    border-radius: 16px;
    overflow-wrap: anywhere;

    &[aria-current="true"] {
      border-color: rgb(var(--v-theme-primary));
    }
  }

  &__item,
  &__decision {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px 20px;
    padding: 18px 20px;
  }

  &__item {
    border-block-end: 1px solid var(--sd-modern-border);
  }

  &__product {
    display: flex;
    align-items: center;
    gap: 12px;
    flex: 1 1 200px;
    min-width: 0;
  }

  &__thumbnail,
  &__file {
    background: var(--sd-modern-inset);
  }

  &__product-copy {
    min-width: 0;

    p {
      margin-block-start: 3px;
      font-size: 12px;
      color: var(--sd-modern-muted);
    }
  }

  &__product-title {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 6px;
  }

  &__variant {
    margin-block-start: 3px;
    padding: 0;
  }

  &__identity {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 12px;
  }

  &__reference {
    padding-inline-end: 12px;
    border-inline-end: 1px solid var(--sd-modern-border);
    font-size: 12px;
    color: var(--sd-modern-muted);
  }

  &__content {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(215px, 30%);
    padding: 20px;
  }

  &__reason {
    display: grid;
    align-content: start;
    gap: 16px;
    min-width: 0;
    padding-inline-end: 24px;

    p {
      margin-block-start: 4px;
    }
  }

  &__reason-value {
    font-weight: 500;
  }

  &__note {
    white-space: pre-wrap;
  }

  &__facts {
    padding-inline-start: 20px;
    border-inline-start: 1px solid var(--sd-modern-border);

    dl > div {
      padding-block: 10px;

      & + div {
        border-block-start: 1px solid var(--sd-modern-border);
      }

      &:last-child {
        padding-block-end: 0;
      }
    }

    dt {
      font-size: 12px;
      color: var(--sd-modern-muted);
    }

    dd {
      font-size: 13px;
      margin-block-start: 2px;
    }
  }

  &__quantity {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;

    dd {
      margin: 0;
      font-weight: 500;
    }
  }

  &__muted {
    font-size: 12px;
    color: var(--sd-modern-muted);
  }

  &__attachments,
  &__actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  &__attachments {
    margin-block-start: 5px;
  }

  &__attachment {
    color: rgb(var(--v-theme-primary));
    text-decoration: none;

    &:hover,
    &:focus-visible {
      background: var(--sd-modern-inset);
    }
  }

  &__file {
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    flex: none;
    border-radius: 6px;
    overflow: hidden;
    color: var(--sd-modern-muted);

    .v-img {
      width: 100%;
      height: 100%;
    }
  }

  &__decision {
    padding-block: 16px;
    border-block-start: 1px solid var(--sd-modern-border);
  }

  &__guidance {
    flex: 1 1 260px;
    gap: 8px;
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 18px;
  }

  &__empty {
    display: grid;
    justify-items: start;
    gap: 6px;
    padding: 20px;
    border-radius: 16px;

    p {
      color: var(--sd-modern-muted);
    }
  }

  @media (max-width: 640px) {
    &__item,
    &__content,
    &__decision {
      padding-inline: 14px;
    }

    &__content {
      grid-template-columns: minmax(0, 1fr);
      gap: 16px;
    }

    &__reason {
      padding-inline-end: 0;
    }

    &__facts {
      padding-block-start: 14px;
      padding-inline-start: 0;
      border-block-start: 1px solid var(--sd-modern-border);
      border-inline-start: 0;
    }

    &__actions {
      width: 100%;

      .v-btn {
        flex: 1 1 auto;
      }
    }
  }

  @media (max-width: 599px), (pointer: coarse) {
    &__actions .sd-modern-button {
      min-height: 44px;
    }

    &__actions .sd-modern-button--x-large {
      min-height: 52px;
    }
  }
}

.return-request-frame {
  text-align: start;
  color: white;
  background-color: #2d3440;
  margin: 12px;

  border-top-right-radius: 12px;
  border-top-left-radius: 12px;

  &.selected-item {
    background-color: #21262f;
  }

  .frame-container {
    padding: 8px;
  }

  &:after {
    background: linear-gradient(
        -45deg,
        #fff 16px,
        red 16px,
        blue 16px,
        transparent 0
      ),
      linear-gradient(45deg, #fff 16px, transparent 0);
    background-position: left top;
    background-repeat: repeat-x;
    background-size: 22px 32px;
    content: " ";
    display: block;

    height: 32px;
    width: 100%;

    position: relative;
    top: 0px;
    left: 0;
  }

  .disabled {
    opacity: 0.5;
    cursor: default;
  }

  small {
    color: rgba(255, 255, 255, 0.89) !important;
  }

  a {
    color: white;
    font-weight: 400;

    &:hover {
      color: #a6cde2;
    }
  }

  .text-muted {
    color: rgba(255, 255, 255, 0.89) !important;
  }

  .variant {
    border-radius: 6px;
    margin: 4px 8px;
  }

  .attachment-container {
    position: relative;
    display: block;
    //background-color: #fff;
    // color: #333;
    border-style: dashed;
    border-width: 1px;
    border-color: white;
    border-radius: 12px;
    margin: 8px;
    padding: 16px 8px;
  }

  .admin {
    padding: 16px;
  }

  b {
    font-weight: 500;
  }

  .title-bar {
    min-height: 64px;

    .image {
      float: right;
      margin: 8px;
      width: 64px;
    }
  }

  .state-badge {
    background-color: #fff;
    color: black;
    border-radius: 16px;
    padding: 6px 22px;
  }
}

.s-order-return--modern {
  .return-request-frame {
    margin: 0 0 20px;
    padding-block: 14px;
    border-block-end: 1px solid var(--sd-modern-border);
    border-radius: 0;
    background: transparent;
    color: rgb(var(--v-theme-on-surface));
    overflow-wrap: anywhere;
    &.selected-item { background: var(--sd-modern-inset); }
    &:after { display: none; }
    > .float-end { float: none !important; text-align: start !important; padding: 0 0 14px !important; font-size: 11px; color: var(--sd-modern-muted); h1 { font-size: 13px; font-weight: 500; line-height: 20px; color: rgb(var(--v-theme-on-surface)); margin: 0; } }
    .frame-container { padding: 0; }
    .title-bar { .image { float: inline-start; margin: 0 12px 8px 0; } b { font-size: 12px; font-weight: 500; } }
    small, .text-muted { color: var(--sd-modern-muted) !important; font-size: 11px; }
    a { color: rgb(var(--v-theme-primary)); font-size: 11px; }
    .attachment-container { flex-wrap: wrap; gap: 12px; border: 0; background: var(--sd-modern-inset); padding: 14px 8px; margin: 16px 0; }
    .admin { padding: 0; > p { color: var(--sd-modern-muted); font-size: 11px; line-height: 1.6; } }
    .widget-buttons { display: flex; flex-wrap: wrap; gap: 10px; > .v-btn { flex: 1 1 160px; } }
    .state-badge { background: none; color: inherit; padding: 0; border-radius: 0; font-size: 11px; }
  }
}
</style>
