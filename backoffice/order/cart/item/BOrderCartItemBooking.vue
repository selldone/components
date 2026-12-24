<template>
  <b-order-cart-item-block :icon="icon" :title="title">
    <template v-if="linked" #end>
      <button type="button" class="b-order-cart-item-booking__link" @click="$emit('schedule')">
        {{ $t("order_service.schedule.title") }}<b-order-processing-icon name="down" :size="14" />
      </button>
    </template>

    <!-- ━━━━━━━━━━━━━━━━ Weekly hours ━━━━━━━━━━━━━━━━ -->
    <ul v-if="entry.weekly.length" class="b-order-cart-item-booking__week">
      <li v-for="day in week" :key="day.name" :class="{ 'b-order-cart-item-booking__day': day.hours.length }">
        <span>{{ day.name }}</span>
        <bdi v-for="hour in day.hours" :key="hour">{{ hour }}</bdi>
      </li>
    </ul>

    <!-- ━━━━━━━━━━━━━━━━ Stay or rental: two ends and the length between them ━━━━━━━━━━━━━━━━ -->
    <dl v-else-if="ends.length" class="b-order-cart-item-booking__span">
      <template v-for="(end, index) in ends" :key="end.label">
        <div v-if="index" class="b-order-cart-item-booking__length">
          <span><b-order-processing-icon :name="stay ? 'moon' : 'clock'" :size="15" />{{ length }}</span>
        </div>
        <div>
          <dt>{{ end.label }}</dt>
          <dd><bdi>{{ end.value }}</bdi><small v-if="end.note"><bdi>{{ end.note }}</bdi></small></dd>
        </div>
      </template>
    </dl>

    <b-order-cart-item-facts v-if="facts.length" :rows="facts" />
  </b-order-cart-item-block>
</template>

<script lang="ts">
import type { PropType } from "vue";
import BOrderProcessingIcon from "../../icon/BOrderProcessingIcon.vue";
import { momentDate, serviceFormat, type Moment, type ScheduleEntry } from "../../dashboard/service/service-order";
import { listText } from "./basket-item";
import BOrderCartItemBlock from "./BOrderCartItemBlock.vue";
import BOrderCartItemFacts, { type Fact } from "./BOrderCartItemFacts.vue";

const TONES = { pending: "warning", held: "warning", confirmed: "success", released: "error" } as const;

/** The time a customer chose for a service. */
export default {
  name: "BOrderCartItemBooking",
  components: { BOrderCartItemBlock, BOrderCartItemFacts, BOrderProcessingIcon },
  emits: ["schedule"],
  props: {
    entry: { type: Object as PropType<ScheduleEntry>, required: true },
    /** "2 nights". */
    length: String,
    /** The page has a Service schedule card to go to. */
    linked: Boolean,
  },
  computed: {
    service_type(): string | undefined {
      return this.entry.item.product?.outputs?.type;
    },
    stay() {
      return this.service_type === "BOOKING";
    },
    rental() {
      return this.service_type === "RENTAL";
    },
    icon() {
      return this.entry.weekly.length ? "repeat" : this.stay ? "bed" : this.rental ? "key" : "calendar";
    },
    title() {
      if (this.entry.weekly.length) return this.$t("process_center.modern.basket_weekly_hours");
      if (this.stay) return this.$t("process_center.modern.basket_stay");
      return this.$t(this.rental ? "global.ServiceTypes.RENTAL.title" : "global.ServiceTypes.APPOINTMENT.title");
    },
    locale(): string {
      return this.getCurrentLanguage().full_locale;
    },
    format() {
      return serviceFormat(this.locale);
    },
    week() {
      return [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
        // 4 January 1970 was a Sunday.
        name: this.format.weekday(weekday + 3),
        hours: this.entry.weekly.find((row) => row.weekday === weekday)?.hours.map((hour) => this.format.time({ day: 0, hour })) ?? [],
      }));
    },
    ends() {
      const { from, to } = this.entry;
      if (!from || !to || !(this.stay || this.rental)) return [];
      const same_day = from.day === to.day;
      const end = (label: string, moment: Moment, last: boolean) => {
        const day = this.date(moment, { weekday: "short", month: "short", day: "numeric" });
        const year = this.date(moment, { year: "numeric" });
        if (!same_day) return { label, value: day, note: listText([year, this.format.time(moment)], this.locale) };
        return { label, value: this.format.time(moment), note: last ? this.$t("process_center.modern.basket_same_day") : listText([day, year], this.locale) };
      };
      return [
        end(this.$t(this.stay ? "order_service.schedule.checkin" : "order_service.schedule.pickup"), from, false),
        end(this.$t(this.stay ? "order_service.schedule.checkout" : "order_service.schedule.return"), to, true),
      ];
    },
    facts(): Fact[] {
      const { from, to, item, state, weekly, zone } = this.entry;
      const facts: Fact[] = [];
      if (from && !weekly.length && !this.ends.length) {
        facts.push({ label: this.$t("order_service.schedule.date"), value: this.date(from, { weekday: "long", month: "short", day: "numeric", year: "numeric" }) });
        if (from.hour !== null)
          facts.push({ label: this.$t("order_service.schedule.time"), value: to?.day === from.day && to.hour !== null ? this.format.hours(from, to) : this.format.time(from) });
      }
      const reservation = item.service_reservation;
      if (reservation?.room_title)
        facts.push({
          label: this.$t(this.rental ? "global.service.capacity.rental_type" : "global.service.capacity.room_type"),
          value: reservation.quantity > 1 ? `${reservation.room_title} × ${this.$n(reservation.quantity)}` : reservation.room_title,
        });
      const location = item.preferences?.location;
      if (location?.title) facts.push({ label: this.$t("process_center.modern.basket_location"), value: location.title, note: location.address });
      if (from && from.hour !== null && !weekly.length)
        facts.push({ label: this.$t("process_center.modern.basket_time_zone"), value: zone.replaceAll("_", " ") });
      if (reservation && state !== "ask")
        facts.push({
          label: this.$t("global.service.capacity.reservation"),
          value: this.$t(state === "pending" ? "process_center.modern.basket_awaiting_approval" : "order_service.schedule.state." + state),
          tone: TONES[state],
        });
      return facts;
    },
  },
  methods: {
    date(moment: Moment, options: Intl.DateTimeFormatOptions) {
      return new Intl.DateTimeFormat(this.locale, { timeZone: "UTC", ...options }).format(momentDate(moment));
    },
  },
};
</script>

<style scoped lang="scss">
.b-order-cart-item-booking {
  &__link {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 0;
    border: 0;
    background: transparent;
    color: rgb(var(--v-theme-primary));
    font: inherit;
    font-size: 13px;
    font-weight: 500;
    line-height: 20px;
    cursor: pointer;
  }
  &__link:hover {
    text-decoration: underline;
  }
  &__link:focus-visible {
    outline: 2px solid rgb(var(--v-theme-primary));
    outline-offset: 2px;
    border-radius: 4px;
  }
  &__week {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 6px;
    max-width: 520px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  &__week > li {
    min-height: 56px;
    padding: 7px 2px;
    border-radius: 9px;
    background: rgba(var(--v-theme-on-surface), 0.035);
    color: var(--sd-modern-muted);
    font-size: 12px;
    line-height: 17px;
    text-align: center;
  }
  &__week > .b-order-cart-item-booking__day {
    background: rgba(var(--v-theme-primary), 0.11);
    color: color-mix(in srgb, rgb(var(--v-theme-primary)) 72%, rgb(var(--v-theme-on-surface)));
  }
  &__week bdi {
    display: block;
    font-weight: 600;
    line-height: 18px;
  }
  &__span {
    display: grid;
    grid-template-columns: auto minmax(56px, 1fr) auto;
    align-items: center;
    gap: 0 16px;
    max-width: 460px;
    margin: 0;
  }
  &__span + .b-order-cart-item-facts {
    margin-block-start: 16px;
  }
  &__span dt,
  &__span small {
    display: block;
    color: var(--sd-modern-muted);
    font-size: 12px;
    font-weight: 400;
    line-height: 17px;
  }
  &__span dd {
    margin: 0;
    font-size: 15px;
    font-weight: 600;
    line-height: 22px;
  }
  &__length {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  &__length::before,
  &__length::after {
    content: "";
    flex: 1;
    height: 1px;
    background: rgba(var(--v-theme-on-surface), 0.2);
  }
  &__length > span {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 12.5px;
    font-weight: 500;
    line-height: 18px;
    white-space: nowrap;
  }
  &__length svg {
    color: var(--sd-modern-muted);
  }
  @media (max-width: 700px), (pointer: coarse) {
    &__link {
      min-height: 44px;
    }
  }
}
</style>
