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

<template>
  <!-- Side panel at the logical end; the list owns every request and permission check. -->
  <v-dialog
    :model-value="!!shipment"
    content-class="b-shipment-details__overlay"
    :transition="
      $vuetify.locale?.isRtl
        ? 'slide-x-transition'
        : 'slide-x-reverse-transition'
    "
    scrollable
    @update:model-value="(open) => !open && $emit('close')"
  >
    <section
      v-if="shipment"
      class="b-shipment-details text-start"
      :aria-labelledby="titleId"
    >
      <header class="b-shipment-details__head">
        <div class="b-shipment-details__nav">
          <span class="b-shipment-details__caption">
            {{
              $t("transportation_orders.details_panel.caption", {
                id: shipment.id,
              })
            }}
            <template v-if="methodName"> · {{ methodName }}</template>
          </span>
          <v-tooltip
            v-for="action in navActions"
            :key="action.key"
            location="top"
            content-class="sd-modern-tooltip"
            open-on-focus
          >
            <template #activator="{ props }">
              <v-btn
                v-bind="props"
                icon
                variant="text"
                class="sd-modern-icon-button"
                :aria-label="action.label"
                :disabled="action.disabled"
                @click="action.run()"
              >
                <v-icon aria-hidden="true">{{ action.icon }}</v-icon>
              </v-btn>
            </template>
            {{ action.label }}
          </v-tooltip>
        </div>
        <h2 :id="titleId" class="b-shipment-details__title">
          {{ $t("global.commons.order") }} {{ orderCode }}
        </h2>
        <p class="b-shipment-details__summary">
          <span class="sd-modern-status sd-modern-status--plain">
            <span
              class="sd-modern-status__dot"
              :class="statusDot"
              aria-hidden="true"
            ></span>
            {{ statusLabel }}
          </span>
          <span v-if="shipment.send_at" class="b-shipment-details__muted">
            {{
              $t("transportation_orders.details_panel.shipped", {
                time: getFromNowString(shipment.send_at),
              })
            }}
          </span>
          <span v-if="itemsCount" class="b-shipment-details__muted">
            {{
              $t(
                "transportation_orders.items_count",
                { count: $n(itemsCount) },
                itemsCount,
              )
            }}
          </span>
        </p>
      </header>

      <div class="b-shipment-details__body">
        <!-- Progress: oldest first; done steps carry a small dark check, the current one its state color. -->
        <section
          class="b-shipment-details__section"
          :aria-labelledby="titleId + '-progress'"
        >
          <h3 :id="titleId + '-progress'" class="b-shipment-details__heading">
            <v-icon size="18" aria-hidden="true">route</v-icon>
            {{ $t("transportation_orders.details_panel.progress") }}
          </h3>
          <ol class="b-shipment-details__steps">
            <li
              v-for="step in steps"
              :key="step.key"
              class="b-shipment-details__step"
              :class="[
                'b-shipment-details__step--' + step.state,
                step.tone && 'b-shipment-details__step--' + step.tone,
              ]"
            >
              <span class="b-shipment-details__mark" aria-hidden="true">
                <v-icon v-if="step.state === 'done'" size="11">check</v-icon>
              </span>
              <span class="b-shipment-details__step-text">
                <span class="b-shipment-details__step-title">{{
                  step.title
                }}</span>
                <time
                  v-if="step.at"
                  :datetime="step.at"
                  class="b-shipment-details__muted"
                  >{{ getLocalTimeString(step.at) }}</time
                >
                <span v-if="step.note" class="b-shipment-details__muted">{{
                  step.note
                }}</span>
              </span>
            </li>
          </ol>
        </section>

        <section
          class="b-shipment-details__section"
          :aria-labelledby="titleId + '-recipient'"
        >
          <h3 :id="titleId + '-recipient'" class="b-shipment-details__heading">
            <v-icon size="18" aria-hidden="true">location_on</v-icon>
            {{ $t("transportation_orders.recipient") }}
          </h3>
          <p v-if="recipientName" class="b-shipment-details__strong">
            {{ recipientName }}
          </p>
          <p v-if="fullAddress" class="b-shipment-details__address">
            <span
              v-if="receiver.country"
              :class="flagClass(receiver.country)"
              role="img"
              :aria-label="countryName($i18n.locale, receiver.country)"
            ></span>
            <span>{{ fullAddress }}</span>
          </p>
          <div class="b-shipment-details__inline">
            <u-map-geo-button
              v-if="receiver.location"
              :location="receiver.location"
              small
              text
              append-icon="north_east"
              rel="noopener noreferrer"
              class="sd-modern-button sd-modern-button--inline"
            />
            <span v-if="shipment.distance" class="b-shipment-details__muted">
              {{ $t("transportation_orders.distance_warehouse") }} ·
              <bdi>{{ shipment.distance }} km</bdi>
            </span>
          </div>
          <div v-if="receiver.phone" class="b-shipment-details__inline">
            <button
              v-copy="receiver.phone"
              type="button"
              class="b-shipment-details__copy"
              :aria-label="$t('global.actions.copy') + ' · ' + receiver.phone"
            >
              <v-icon size="14" aria-hidden="true">content_copy</v-icon>
              <bdi>{{ receiver.phone }}</bdi>
            </button>
            <u-button-whatsapp
              :shop="shop"
              modern
              :user="{ phone: receiver.phone, name: recipientName }"
            />
          </div>
        </section>

        <section
          class="b-shipment-details__section"
          :aria-labelledby="titleId + '-handoff'"
        >
          <h3 :id="titleId + '-handoff'" class="b-shipment-details__heading">
            <v-icon size="18" aria-hidden="true">local_shipping</v-icon>
            {{ $t("transportation_orders.handoff") }}
          </h3>
          <div class="b-shipment-details__identity">
            <v-avatar
              v-if="shipment.service"
              size="32"
              rounded="lg"
              class="b-shipment-details__logo"
            >
              <v-img
                :src="
                  DeliveryServiceHelper.GetDeliveryServiceIconById(
                    shipment.service.service_id,
                  )
                "
              />
            </v-avatar>
            <v-avatar
              v-else-if="shipment.person"
              size="32"
              class="avatar-gradient -thin -role"
            >
              <v-img :src="getUserAvatar(shipment.person.user_id)" />
            </v-avatar>
            <span
              v-else
              class="b-shipment-details__placeholder"
              aria-hidden="true"
            >
              <v-icon size="18">back_hand</v-icon>
            </span>
            <span class="b-shipment-details__identity-text">
              <template v-if="shipment.service">
                <span class="b-shipment-details__strong">{{
                  serviceName
                }}</span>
                <span
                  class="sd-modern-status sd-modern-status--plain b-shipment-details__muted"
                >
                  <span
                    class="sd-modern-status__dot"
                    :class="
                      shipment.service.livemode
                        ? 'sd-modern-status__dot--success'
                        : 'sd-modern-status__dot--warning'
                    "
                    aria-hidden="true"
                  ></span>
                  {{
                    $t(
                      shipment.service.livemode
                        ? "global.commons.live"
                        : "global.commons.debug",
                    )
                  }}
                  <template v-if="serviceLevel"> · {{ serviceLevel }}</template>
                </span>
              </template>
              <template v-else-if="shipment.person">
                <!-- The courier's page (shop dashboard only): overview, jobs, activity and settings. -->
                <router-link
                  v-if="courierPage && shipment.person.id"
                  :to="{
                    name: 'BPageTransportationCourierDashboard',
                    params: {
                      transportation_id: shipment.transportation_id || transportation?.id,
                      person_id: shipment.person.id,
                    },
                  }"
                  class="b-shipment-details__strong b-shipment-details__courier-link"
                  >{{ personName }}</router-link
                >
                <span v-else class="b-shipment-details__strong">{{ personName }}</span>
                <span class="b-shipment-details__muted">{{
                  $t("transportation_orders.courier")
                }}</span>
              </template>
              <template v-else>
                <span class="b-shipment-details__strong">{{
                  $t("transportation_orders.unassigned")
                }}</span>
                <span class="b-shipment-details__muted">{{
                  $t(
                    shipment.status === "PENDING"
                      ? "transportation_orders.details_panel.unassigned_pending"
                      : "transportation_orders.details_panel.unassigned_done",
                  )
                }}</span>
              </template>
            </span>
            <delivery-service-fulfilled-button
              v-if="shipment.service"
              :delivery-service="shipment.service"
              :transportation-order="shipment"
              :has-refresh="canRefresh"
              modern
              @refresh="$emit('refresh')"
            />
          </div>
          <dl
            v-if="reference || trackingLink"
            class="b-shipment-details__facts"
          >
            <div v-if="reference">
              <dt>{{ $t("transportation_orders." + reference.kind) }}</dt>
              <dd>
                <button
                  v-copy="reference.value"
                  type="button"
                  class="b-shipment-details__copy b-shipment-details__code"
                  :aria-label="
                    $t('global.actions.copy') + ' · ' + reference.value
                  "
                >
                  <v-icon size="13" aria-hidden="true">content_copy</v-icon>
                  <bdi>{{ reference.value }}</bdi>
                </button>
              </dd>
            </div>
            <div v-if="trackingLink">
              <dt>{{ $t("transportation_orders.tracking") }}</dt>
              <dd>
                <a
                  :href="trackingLink"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="b-shipment-details__link"
                >
                  {{ $t("transportation_orders.open_tracking")
                  }}<v-icon size="14" aria-hidden="true">north_east</v-icon>
                </a>
              </dd>
            </div>
          </dl>
        </section>

        <section
          class="b-shipment-details__section"
          :aria-labelledby="titleId + '-label'"
        >
          <h3 :id="titleId + '-label'" class="b-shipment-details__heading">
            <v-icon size="18" aria-hidden="true">description</v-icon>
            {{ $t("transportation_orders.details_panel.label") }}
          </h3>
          <div
            v-if="shipment.label"
            class="b-shipment-details__inline b-shipment-details__inline--spread"
          >
            <span class="b-shipment-details__muted">{{
              $t("transportation_orders.details_panel.label_ready")
            }}</span>
            <v-btn
              :href="shipment.label"
              target="_blank"
              rel="noopener noreferrer"
              variant="outlined"
              class="sd-modern-button"
              prepend-icon="download"
            >
              {{ $t("transportation_orders.download_label") }}
            </v-btn>
          </div>
          <p v-else class="b-shipment-details__muted">
            {{ $t("transportation_orders.details_panel.no_label") }}
          </p>
        </section>

        <section
          class="b-shipment-details__section"
          :aria-labelledby="titleId + '-charges'"
        >
          <h3 :id="titleId + '-charges'" class="b-shipment-details__heading">
            <v-icon size="18" aria-hidden="true">payments</v-icon>
            {{ $t("transportation_orders.details_panel.charges") }}
          </h3>
          <dl class="b-shipment-details__facts">
            <div>
              <dt>{{ $t("transportation_orders.shipping_charge") }}</dt>
              <dd>
                <u-price
                  v-if="order.delivery_price > 0"
                  :amount="order.delivery_price"
                  :currency="order.currency"
                />
                <span v-else-if="order.delivery_price === 0">{{
                  $t("global.commons.free")
                }}</span>
                <span v-else-if="order.delivery_price === -1">{{
                  $t("transportation_orders.charge_on_delivery")
                }}</span>
                <span v-else>—</span>
                <small v-if="chargeNote" class="b-shipment-details__muted">
                  · {{ chargeNote }}</small
                >
              </dd>
            </div>
            <div v-if="order.tax_shipping">
              <dt>{{ $t("global.commons.shipping_tax") }}</dt>
              <dd>
                <u-price
                  :amount="order.tax_shipping"
                  :currency="order.currency"
                />
              </dd>
            </div>
            <div v-if="!shipment.rate && shipment.amount">
              <dt>{{ $t("transportation_orders.shipment_amount") }}</dt>
              <dd>
                <u-price
                  :amount="shipment.amount"
                  :currency="shipment.currency"
                />
              </dd>
            </div>
            <div v-if="showCod">
              <dt>{{ $t("transportation_orders.cod.title") }}</dt>
              <dd>
                <span class="sd-modern-status sd-modern-status--plain">
                  <span
                    v-if="cod.dot"
                    class="sd-modern-status__dot"
                    :class="cod.dot"
                    aria-hidden="true"
                  ></span>
                  <template v-if="cod.key === 'due'">
                    <u-price :amount="cod.amount" :currency="cod.currency" />
                    {{ $t("transportation_orders.cod.due") }}
                  </template>
                  <template v-else>{{ cod.text }}</template>
                </span>
              </dd>
            </div>
          </dl>
          <div v-if="shipment.rate" class="b-shipment-details__rate">
            <p class="b-shipment-details__muted">
              {{ $t("transportation_orders.provider_rate") }}
            </p>
            <b-transportation-service-rate :rate="shipment.rate" />
          </div>
        </section>
      </div>

      <footer class="b-shipment-details__foot">
        <b-order-button-basket
          v-if="order.id"
          :order="order"
          variant="outlined"
          class="sd-modern-button"
          small
        />
        <v-spacer />
        <v-menu
          v-if="shipment.status === 'PENDING' && canChangeStatus"
          location="top end"
        >
          <template #activator="{ props }">
            <v-btn
              v-bind="props"
              variant="outlined"
              class="sd-modern-button"
              append-icon="expand_more"
              :loading="busyStatus"
            >
              {{ $t("global.actions.change_state") }}
            </v-btn>
          </template>
          <v-list class="sd-modern-menu text-start" density="compact">
            <v-list-item
              v-for="target in statusTargets"
              :key="target.code"
              @click="$emit('status', target.code)"
            >
              <template #prepend>
                <span
                  class="sd-modern-status__dot me-3"
                  :class="target.dot"
                  aria-hidden="true"
                ></span>
              </template>
              <v-list-item-title>{{ target.title }}</v-list-item-title>
            </v-list-item>
            <v-list-item disabled class="b-shipment-details__menu-note">
              <v-list-item-subtitle>{{
                $t("transportation_orders.status_confirm_hint")
              }}</v-list-item-subtitle>
            </v-list-item>
          </v-list>
        </v-menu>
      </footer>
    </section>
  </v-dialog>
</template>

<script lang="ts">
import BOrderButtonBasket from "../../../order/button/basket/BOrderButtonBasket.vue";
import DeliveryServiceFulfilledButton from "../../../transportation/DeliveryServiceFulfilledButton.vue";
import BTransportationServiceRate from "../../../transportation/service/rate/BTransportationServiceRate.vue";
import UButtonWhatsapp from "../../../../ui/button/whatsapp/UButtonWhatsapp.vue";
import UMapGeoButton from "@selldone/components-vue/ui/map/geo-button/UMapGeoButton.vue";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import { DeliveryServiceHelper, MapHelper } from "@selldone/core-js/helper";
import { useId } from "vue";
import {
  STATUS_DOT,
  countryName,
  flagClass,
  historyEntries,
  isWebLink,
  shipmentReference,
} from "./shipmentDisplay.ts";

export default {
  name: "BTransportationShipmentDetails",
  mixins: [DateMixin],
  components: {
    BOrderButtonBasket,
    DeliveryServiceFulfilledButton,
    BTransportationServiceRate,
    UButtonWhatsapp,
    UMapGeoButton,
  },
  props: {
    /** The open shipment row, or null while the panel is closed. */
    shipment: { type: Object, default: null },
    /** The row's basket (shop) or vendor order (vendor panel). */
    order: { type: Object, default: () => ({}) },
    shop: { type: Object, required: true },
    transportation: { type: Object, default: null },
    methodName: { type: String, default: "" },
    serviceName: { type: String, default: "" },
    serviceLevel: { type: String, default: "" },
    personName: { type: String, default: "" },
    /** Delivery info of this shipment (cash on delivery state), when the list loaded it. */
    info: { type: Object, default: null },
    infoBusy: Boolean,
    canChangeStatus: Boolean,
    canRefresh: Boolean,
    busyStatus: Boolean,
    hasSiblings: Boolean,
  },
  emits: ["close", "step", "status", "refresh"],
  setup() {
    return { titleId: `shipment-details-${useId()}` };
  },
  computed: {
    /** The courier page exists in the shop dashboard only, not in vendor or role panels. */
    courierPage(): boolean {
      if (!("$router" in this) || !this.$router?.hasRoute?.("BPageTransportationCourierDashboard")) return false;
      return !(this.$route?.params?.vendor_id && this.$route?.matched?.some((record) => record.meta?.vendor));
    },
    DeliveryServiceHelper() {
      return DeliveryServiceHelper;
    },
    receiver() {
      return this.order?.receiver_info ?? {};
    },
    recipientName() {
      return this.order?.customer?.name || this.receiver.name || "";
    },
    fullAddress() {
      return MapHelper.GenerateFullAddressFromMapInfo(this.receiver) || "";
    },
    orderCode() {
      return this.order?.id
        ? this.getBasketOrderCode(this.order)
        : this.shipment?.basket_id;
    },
    itemsCount() {
      return this.order?.items?.length ?? 0;
    },
    statusLabel() {
      return this.$t(
        `global.commons.${String(this.shipment?.status).toLowerCase()}`,
      );
    },
    statusDot() {
      return STATUS_DOT[this.shipment?.status] ?? "";
    },
    reference() {
      return this.shipment ? shipmentReference(this.shipment) : null;
    },
    trackingLink() {
      return isWebLink(this.shipment?.track)
        ? this.shipment.track.trim()
        : null;
    },
    chargeNote() {
      const price = this.order?.delivery_price;
      if (price > 0) return this.$t("transportation_orders.charge_paid");
      if (price === -1)
        return this.$t("transportation_orders.charge_on_delivery_note");
      return "";
    },
    navActions() {
      return [
        {
          key: "prev",
          icon: "chevron_left",
          label: this.$t("transportation_orders.details_panel.previous"),
          disabled: !this.hasSiblings,
          run: () => this.$emit("step", -1),
        },
        {
          key: "next",
          icon: "chevron_right",
          label: this.$t("transportation_orders.details_panel.next"),
          disabled: !this.hasSiblings,
          run: () => this.$emit("step", 1),
        },
        {
          key: "close",
          icon: "close",
          label: this.$t("global.actions.close"),
          disabled: false,
          run: () => this.$emit("close"),
        },
      ];
    },
    statusTargets() {
      return ["DELIVERED", "RETURNED", "CANCELED"].map((code) => ({
        code,
        dot: STATUS_DOT[code],
        title: this.$t(`global.commons.${code.toLowerCase()}`),
      }));
    },
    showCod() {
      return !!(this.transportation?.cod || this.shipment?.payment_at);
    },
    cod() {
      const shipment = this.shipment;
      if (shipment?.payment_at)
        return {
          key: "collected",
          dot: STATUS_DOT.DELIVERED,
          text: this.$t("transportation_orders.cod.collected", {
            time: this.getLocalTimeString(shipment.payment_at),
          }),
        };
      if (this.infoBusy)
        return {
          key: "loading",
          text: this.$t("transportation_orders.cod.loading"),
        };
      const info = this.info;
      if (info?.unavailable)
        return {
          key: "unavailable",
          text: this.$t("transportation_orders.cod.unavailable"),
        };
      if (info?.basket_status === "COD") {
        const amount = Number(info.cod_amount_due ?? info.order_price) || 0;
        if (amount > 0 && ["PENDING", "DELIVERED"].includes(shipment?.status))
          return {
            key: "due",
            dot: STATUS_DOT.PENDING,
            amount,
            currency: info.order_currency,
          };
        return {
          key: "not_collected",
          dot: STATUS_DOT.CANCELED,
          text: this.$t("transportation_orders.cod.not_collected"),
        };
      }
      return {
        key: "none",
        text: this.$t("transportation_orders.cod.not_used"),
      };
    },
    steps() {
      const shipment = this.shipment;
      if (!shipment) return [];
      const steps: Record<string, any>[] = [];
      if (shipment.created_at)
        steps.push({
          key: "created",
          title: shipment.service_id
            ? this.$t("transportation_orders.timeline.booked", {
                provider: this.serviceName,
              })
            : this.$t("transportation_orders.timeline.created"),
          at: shipment.created_at,
        });
      if (shipment.send_at)
        steps.push({
          key: "sent",
          title: this.$t("transportation_orders.timeline.sent"),
          at: shipment.send_at,
        });
      historyEntries(shipment.history).forEach((entry, index) => {
        const place = [entry.location?.city, entry.location?.state]
          .filter(Boolean)
          .join(", ");
        steps.push({
          key: `history-${index}`,
          title: String(entry.status || entry.detail),
          note: [entry.status ? entry.detail : null, place]
            .filter(Boolean)
            .join(" · "),
          at: Number.isFinite(Date.parse(entry.date)) ? entry.date : null,
        });
      });
      if (shipment.status === "PENDING") {
        steps.push({
          key: "transit",
          title: this.$t("transportation_orders.timeline.in_transit"),
          note: shipment.send_at
            ? this.$t("transportation_orders.timeline.since", {
                time: this.getFromNowString(shipment.send_at),
              })
            : "",
          state: "current",
          tone: "primary",
        });
        steps.push({
          key: "next",
          title: this.$t("global.commons.delivered"),
          note: this.$t("transportation_orders.timeline.waiting"),
          state: "next",
        });
      } else if (shipment.status === "DELIVERED") {
        steps.push({
          key: "delivered",
          title: this.$t("global.commons.delivered"),
          at: shipment.deliver_at,
          state: shipment.payment_at ? "done" : "current",
          tone: "success",
        });
      } else if (shipment.status === "RETURNED") {
        steps.push({
          key: "returned",
          title: this.$t("transportation_orders.timeline.returned"),
          at: shipment.return_at,
          state: "current",
          tone: "warning",
        });
      } else if (shipment.status === "CANCELED") {
        steps.push({
          key: "canceled",
          title: this.$t("global.commons.canceled"),
          note: shipment.updated_at
            ? this.$t("transportation_orders.timeline.last_update", {
                time: this.getLocalTimeString(shipment.updated_at),
              })
            : "",
          state: "current",
          tone: "error",
        });
      }
      if (shipment.payment_at)
        steps.push({
          key: "paid",
          title: this.$t("transportation_orders.timeline.cash_collected"),
          at: shipment.payment_at,
          state: "current",
          tone: "success",
        });
      return steps.map((step) => ({ state: "done", ...step }));
    },
  },
  methods: {
    flagClass,
    countryName,
  },
};
</script>

<style lang="scss" scoped>
// The dialog content is teleported, so its frame is styled through its own content class.
:global(.v-dialog > .v-overlay__content.b-shipment-details__overlay) {
  position: absolute;
  inset-block: 0;
  inset-inline: auto 0;
  width: min(460px, 100%) !important;
  max-width: 100% !important;
  height: 100%;
  max-height: 100% !important;
  margin: 0 !important;
}

.b-shipment-details {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-width: 0;
  color: var(--sd-modern-text, rgb(var(--v-theme-on-surface)));
  font-size: 13px;
  line-height: 19px;
  background: rgb(var(--v-theme-surface));
  box-shadow: -12px 0 40px rgba(22, 24, 29, 0.18);

  p {
    margin: 0;
  }

  &__head {
    padding: 16px 22px 14px;
  }

  &__nav {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  &__caption {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    color: var(--sd-modern-muted);
    font-size: 10px;
    line-height: 15px;
    letter-spacing: 0.65px;
    text-transform: uppercase;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__title {
    margin: 6px 0 0;
    font-size: 20px;
    font-weight: 600;
    line-height: 28px;
    letter-spacing: -0.2px;
    overflow-wrap: anywhere;
  }

  &__summary {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 14px;
    margin-block-start: 4px !important;
  }

  &__body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }

  &__section {
    padding: 16px 22px;
    border-block-start: 1px solid var(--sd-modern-border);
  }

  &__heading {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0 0 10px;
    font-size: 13px;
    font-weight: 600;
    line-height: 19px;

    .v-icon {
      color: var(--sd-modern-muted);
    }
  }

  &__muted {
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 17px;
  }

  &__strong {
    font-weight: 500;
    overflow-wrap: anywhere;
  }

  &__courier-link {
    color: inherit;
    text-decoration: underline;
    text-decoration-color: rgba(var(--v-theme-on-surface), 0.3);
    text-underline-offset: 3px;

    &:hover,
    &:focus-visible {
      color: rgb(var(--v-theme-primary));
      text-decoration-color: currentColor;
    }
  }

  &__address {
    display: flex;
    gap: 8px;
    margin-block-start: 2px !important;
    overflow-wrap: anywhere;

    .fi {
      flex: none;
      margin-block-start: 4px;
      border-radius: 2px;
    }
  }

  &__inline {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 12px;
    margin-block-start: 6px;

    &--spread {
      flex-wrap: nowrap;
      justify-content: space-between;
      gap: 12px;
      margin-block-start: 0;
    }
  }

  &__copy {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    max-width: 100%;
    min-height: 28px;
    padding: 0;
    color: inherit;
    font: inherit;
    text-align: start;
    background: transparent;
    border: 0;
    cursor: copy;
    overflow-wrap: anywhere;

    .v-icon {
      color: var(--sd-modern-muted);
    }
  }

  &__code {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
  }

  &__identity {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  &__identity-text {
    display: grid;
    flex: 1;
    min-width: 0;
  }

  &__logo {
    border: 1px solid var(--sd-modern-border);
  }

  &__placeholder {
    display: grid;
    flex: none;
    place-items: center;
    width: 32px;
    height: 32px;
    color: var(--sd-modern-muted);
    background: var(--sd-modern-inset, rgba(22, 24, 29, 0.05));
    border-radius: 9px;
  }

  &__facts {
    margin: 12px 0 0;

    > div {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 14px;
      padding: 8px 0;
      border-block-start: 1px solid var(--sd-modern-border);
    }

    dt {
      flex: none;
      color: var(--sd-modern-muted);
    }

    dd {
      min-width: 0;
      margin: 0;
      text-align: end;
      font-variant-numeric: tabular-nums;
      overflow-wrap: anywhere;
    }
  }

  &__section:last-child &__facts {
    margin-block-start: 0;

    > div:first-child {
      border-block-start: 0;
      padding-block-start: 0;
    }
  }

  &__link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: rgb(var(--v-theme-primary));
    text-decoration: none;
  }

  &__rate {
    margin-block-start: 10px;
  }

  &__steps {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  &__step {
    position: relative;
    display: flex;
    gap: 12px;
    padding-block-end: 12px;

    // The path between steps, from below this mark to the next one.
    &:not(:last-child)::before {
      content: "";
      position: absolute;
      inset-block: 20px 0;
      inset-inline-start: 7.5px;
      width: 1px;
      background: rgba(22, 24, 29, 0.14);
    }
  }

  &__mark {
    position: relative;
    z-index: 1;
    display: grid;
    flex: none;
    place-items: center;
    box-sizing: border-box;
    width: 16px;
    height: 16px;
    margin-block-start: 2px;
    border-radius: 50%;
  }

  &__step--done &__mark {
    color: var(--sd-modern-text, #16181d);
    background: rgb(var(--v-theme-surface));
    border: 1.5px solid currentColor;
  }

  &__step--current &__mark {
    background: rgb(var(--v-theme-primary));
  }

  &__step--current.b-shipment-details__step--success &__mark {
    background: rgb(var(--v-theme-success));
  }

  &__step--current.b-shipment-details__step--warning &__mark {
    background: rgb(var(--v-theme-warning));
  }

  &__step--current.b-shipment-details__step--error &__mark {
    background: rgb(var(--v-theme-error));
  }

  &__step--next &__mark {
    background: rgb(var(--v-theme-surface));
    border: 1.5px dashed rgba(22, 24, 29, 0.32);
  }

  &__step-text {
    display: grid;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  &__step--current &__step-title {
    font-weight: 600;
  }

  &__step--next &__step-title {
    color: var(--sd-modern-muted);
  }

  &__foot {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    padding: 14px 22px 18px;
    border-block-start: 1px solid var(--sd-modern-border);
  }
}

.b-shipment-details__menu-note {
  min-height: 0 !important;
  opacity: 1 !important;
}

@media (max-width: 600px), (pointer: coarse) {
  .b-shipment-details {
    &__copy {
      min-height: 44px;
    }

    &__head,
    &__section,
    &__foot {
      padding-inline: 16px;
    }
  }
}
</style>
