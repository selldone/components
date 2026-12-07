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
  <div class="s-order-updates">
    <!-- Who carries the order -->
    <div v-if="carrier">
      <span class="s-order-cap">
        {{ $t("order_page.delivery.updates.carrier") }}
      </span>
      <p class="s-order-updates__carrier">
        <v-avatar v-if="carrier.image" :rounded="carrier.rounded" size="24">
          <v-img :src="carrier.image" alt="" />
        </v-avatar>
        <strong>{{ carrier.name }}</strong>
        <span v-if="carrier.kind" class="s-order-muted">
          · {{ carrier.kind }}
        </span>
      </p>
      <v-btn
        v-if="carrier.phone"
        :href="`tel:${carrier.phone}`"
        class="s-order-btn ms-n2"
        color="primary"
        prepend-icon="phone"
        variant="text"
      >
        {{ $t("order_page.delivery.updates.call_courier") }}
      </v-btn>
    </div>

    <!-- The shipment's path, read from the top: finished steps, the current one, then what comes next -->
    <div v-if="events.length">
      <span class="s-order-cap">
        {{
          $t(
            pickup
              ? "order_page.delivery.updates.pickup_title"
              : "order_page.delivery.updates.title",
          )
        }}
      </span>
      <ol class="s-order-updates__list">
        <li
          v-for="event in events"
          :key="event.key"
          :aria-current="event.stage === 'current' ? 'step' : undefined"
          :class="`s-order-updates__event--${event.stage}`"
          :style="{ '--order-update': event.color }"
          class="s-order-updates__event"
        >
          <span aria-hidden="true" class="s-order-updates__rail">
            <span class="s-order-updates__mark">
              <v-icon v-if="event.icon" size="11">{{ event.icon }}</v-icon>
            </span>
            <i></i>
          </span>
          <div class="s-order-updates__body">
            <strong>{{ event.title }}</strong>
            <span v-if="event.note || event.date" class="s-order-muted">
              {{ event.note }}
              <template v-if="event.note && event.date"> · </template>
              <time v-if="event.date" :datetime="event.iso">
                {{ getLocalTimeStringSmall(event.date) }}
              </time>
            </span>
          </div>
        </li>
      </ol>
    </div>
    <p v-else class="s-order-muted s-order-updates__wait">
      <v-icon aria-hidden="true" size="18">info_outline</v-icon>
      {{
        $t(
          pickup
            ? "order_page.delivery.updates.waiting_pickup"
            : "order_page.delivery.updates.waiting",
        )
      }}
    </p>
  </div>
</template>

<script lang="ts">
import { ShopTransportations } from "@selldone/core-js/enums/logistic/ShopTransportations";
import { Order } from "@selldone/core-js/models/shop/order/order";
import DateMixin from "../../../mixin/date/DateMixin";

/** Outcome of a shipment with the color and icon that mark it. */
const OUTCOMES = {
  CANCELED: { key: "canceled", color: "#c62828", icon: "close" },
  RETURNED: { key: "returned", color: "#b26a00", icon: "undo" },
  DELIVERED: { key: "delivered", color: "#157f3c", icon: "check" },
};

/**
 * Shipment story of an order for its customer: who carries it and every known step.
 * It reads the same shipment record for pickup, the store's own delivery, a store courier and a shipping service.
 */
export default {
  name: "SOrderShipmentUpdates",
  mixins: [DateMixin],
  inject: { $shop: { default: null } },
  props: {
    /** Latest shipment record of the order (or of one seller's parcel), when the seller made one. */
    shipment: { type: Object, default: null },
    /** Delivery state code of the order. */
    state: String,
    /** Code of the shipping method the customer chose. */
    method: String,
    placedAt: [String, Number],
    deliveredAt: [String, Number],
    pickup: Boolean,
    /** Who sends the order when it is not the store itself. */
    seller: String,
  },

  computed: {
    sender() {
      return this.seller || this.$shop?.title;
    },

    /** Final result of the shipment, or null while it is still open. */
    outcome() {
      const shipment = this.shipment || {};
      if (shipment.status === "CANCELED") return "CANCELED";
      if (shipment.status === "RETURNED" || shipment.return_at)
        return "RETURNED";
      return shipment.status === "DELIVERED" ||
        shipment.deliver_at ||
        this.state === Order.DeliveryStateCode.ToCustomer
        ? "DELIVERED"
        : null;
    },

    /** The order left the seller (or waits at the pickup point). */
    sent() {
      return Boolean(
        this.shipment?.send_at ||
        this.state === Order.DeliveryStateCode.SentOrder ||
        this.outcome === "RETURNED" ||
        this.outcome === "DELIVERED",
      );
    },

    carrier() {
      if (this.pickup) return null;
      const label = (key) => this.$t("order_page.delivery.updates." + key);
      const method = ShopTransportations[this.method];
      const kind = (name) =>
        [name, method && this.$t(method.name)].filter(Boolean).join(" · ");

      const service = this.shipment?.service;
      if (service) {
        const provider = service.delivery_service;
        return {
          name: provider?.name || label("service"),
          kind: kind(provider?.name && label("service")),
          image: provider?.icon && this.getShopImagePath(provider.icon),
          rounded: "lg",
        };
      }

      const person = this.shipment?.person;
      if (person) {
        return {
          name: person.user?.name || label("courier"),
          kind: kind(person.user?.name && label("courier")),
          image: person.user_id && this.getUserAvatar(person.user_id),
          phone: person.user?.phone,
        };
      }

      return this.sent && this.sender
        ? { name: this.sender, kind: kind(label("store")) }
        : null;
    },

    events() {
      const shipment = this.shipment || {};
      const outcome = this.outcome;
      if (!this.sent && !outcome && !shipment.scheduled_at) return [];

      const label = (key, values?) =>
        this.$t("order_page.delivery.updates." + key, values);
      const place = (location) =>
        [location?.city, location?.state, location?.country]
          .filter(Boolean)
          .join(", ");
      const carrier = this.carrier?.name;
      const service = shipment.service;
      const person = shipment.person;

      // Carrier scans, oldest first. The scan that closes the shipment becomes its last step.
      const scans = (Array.isArray(shipment.history) ? shipment.history : [])
        .filter((scan) => scan?.date)
        .sort((a, b) => +new Date(a.date) - +new Date(b.date));
      const moves = scans.filter((scan) => scan.status !== outcome);
      const closing = scans.filter((scan) => scan.status === outcome).pop();

      const steps = [];
      const add = (key, title, note?, date?) =>
        steps.push({ key, title, note, date });

      if (this.placedAt) add("placed", label("placed"), null, this.placedAt);
      if (shipment.scheduled_at) {
        add("scheduled", label("scheduled"), null, shipment.scheduled_at);
      }

      if (this.sent) {
        if (this.pickup) {
          const waiting = outcome ? null : label("ready_note");
          add("sent", label("ready"), waiting, shipment.send_at);
        } else if (service) {
          const title = label("sent_service", { carrier });
          add("sent", title, null, shipment.send_at);
        } else if (person) {
          const title = label("sent_courier");
          add("sent", title, person.user?.name, shipment.send_at);
        } else {
          const title = label("sent_store", { seller: this.sender });
          add("sent", title, null, shipment.send_at);
        }
      }

      moves.forEach((scan, index) => {
        const title = scan.detail || label("scan");
        add("scan-" + index, title, place(scan.location), scan.date);
      });

      // Without carrier scans, say in words what "in transit" means for this method.
      if (this.sent && !this.pickup && !moves.length) {
        const end = shipment.deliver_at || this.deliveredAt;
        if (!outcome) {
          const who = service ? "service" : person ? "courier" : "store";
          const names = { carrier, seller: this.sender };
          add("transit", label("transit"), label("transit_" + who, names));
        } else if (outcome === "DELIVERED" && shipment.send_at && end) {
          const from = this.getLocalDateStringSmall(shipment.send_at);
          const to = this.getLocalDateStringSmall(end);
          const took = this.span(shipment.send_at, end);
          add("transit", label("transit"), `${from} – ${to} · ${took}`);
        }
      }

      if (shipment.payment_at) {
        add("paid", label("cod_paid"), null, shipment.payment_at);
      }

      if (outcome) {
        const key =
          this.pickup && outcome === "DELIVERED"
            ? "picked_up"
            : OUTCOMES[outcome].key;
        const scanned = closing && [closing.detail, place(closing.location)];
        const note =
          scanned?.filter(Boolean).join(" · ") || label(key + "_note");
        const date =
          outcome === "DELIVERED"
            ? shipment.deliver_at || this.deliveredAt
            : outcome === "RETURNED" && shipment.return_at;
        add(key, label(key), note, date || closing?.date);
      }

      // The last step is where the shipment stands; an open shipment also shows what comes next.
      const current = steps.length - 1;
      if (!outcome) {
        add("next", label(this.pickup ? "next_pickup" : "next_delivery"));
      }
      return steps.map((step, index) => ({
        ...step,
        stage:
          index < current ? "done" : index === current ? "current" : "next",
        icon:
          index < current
            ? "check"
            : index === current && OUTCOMES[outcome]?.icon,
        color: index === current ? OUTCOMES[outcome]?.color : undefined,
        iso: step.date ? new Date(step.date).toISOString() : undefined,
      }));
    },
  },

  methods: {
    /** Length of a period in whole days, or in hours when it is shorter than a day. */
    span(start, end) {
      const hours = Math.max(
        1,
        Math.round((+new Date(end) - +new Date(start)) / 3600000),
      );
      const [value, unit] =
        hours < 24 ? [hours, "hour"] : [Math.round(hours / 24), "day"];
      return new Intl.NumberFormat(window.$language?.full_locale, {
        style: "unit",
        unit,
        unitDisplay: "long",
      }).format(value);
    },
  },
};
</script>

<style lang="scss" scoped>
.s-order-updates {
  display: grid;
  gap: 14px;

  &__carrier {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px 8px;
  }

  &__list {
    margin: 6px 0 0;
    padding: 0;
    list-style: none;
  }
  &__event {
    display: flex;
    gap: 12px;
  }

  // Mark of a step and the line that joins it to the step below.
  &__rail {
    display: flex;
    flex: none;
    flex-direction: column;
    align-items: center;
    width: 16px;
    padding-block-start: 3px;

    > i {
      flex: 1;
      width: 2px;
      margin-block-start: 4px;
      background-color: rgba(var(--v-theme-on-surface), 0.1);
    }
  }
  &__event:last-child &__rail > i {
    background-color: transparent;
  }
  // A finished step: small dark check in a thin ring.
  &__mark {
    display: grid;
    box-sizing: border-box;
    width: 16px;
    height: 16px;
    place-items: center;
    border: 1.5px solid rgba(var(--v-theme-on-surface), 0.28);
    border-radius: 50%;
    background-color: rgb(var(--v-theme-surface));
    color: rgb(var(--v-theme-on-surface));
  }

  &__body {
    display: grid;
    min-width: 0;
    padding-block-end: 14px;

    strong {
      font-weight: 500;
    }
  }
  &__event:last-child &__body {
    padding-block-end: 0;
  }

  // Where the shipment stands now: filled with the color of its state.
  &__event--current {
    .s-order-updates__mark {
      border: 0;
      background-color: var(--order-update, rgb(var(--v-theme-primary)));
      box-shadow: 0 0 0 4px rgba(var(--v-theme-on-surface), 0.08);
      color: #fff;
    }
    .s-order-updates__body strong {
      font-weight: 600;
    }
  }
  // Not reached yet.
  &__event--next {
    .s-order-updates__mark {
      border-color: rgba(var(--v-theme-on-surface), 0.16);
    }
    .s-order-updates__body strong {
      font-weight: 400;
      color: var(--order-muted);
    }
  }

  &__wait {
    display: flex;
    align-items: flex-start;
    gap: 8px;

    .v-icon {
      margin-block-start: 1px;
    }
  }
}
</style>
