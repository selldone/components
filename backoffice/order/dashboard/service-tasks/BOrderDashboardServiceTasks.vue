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

<template>
  <b-order-service-card
    id="order-service-progress"
    icon="checklist"
    :title="$t('order_service.progress.title')"
    :status="stage === 'completed' ? 'complete' : stage === 'ready' || stage === 'active' ? 'active' : null"
    :subtitle="subtitle"
  >
    <template v-if="end_status" #end>
      <span class="service-status" :class="{ 'service-status--bad': end_status.tone === 'bad' }"><span class="service-dot" :class="'service-dot--' + end_status.tone" aria-hidden="true"></span>{{ end_status.text }}</span>
    </template>

    <!-- ━━━━━━━━━━━━━━━━ The next step ━━━━━━━━━━━━━━━━ -->
    <b-order-service-steps v-if="stage === 'steps' && !vendor" :steps="steps" />

    <div v-else-if="stage === 'ready' || stage === 'active'" class="service-progress__stage">
      <div>
        <h3>{{ $t("order_service.progress." + (stage === "ready" ? "ready" : open_works.length ? "active" : "all_done")) }}</h3>
        <p>{{ stage_text }}</p>
        <div v-if="meter" class="service-progress__meter">
          <span aria-hidden="true"><i :style="{ inlineSize: meter.share + '%' }"></i></span>
          <strong>{{ meter.text }}</strong>
        </div>
      </div>
      <v-btn v-if="stage === 'ready' && !readonly" variant="flat" color="primary" class="sd-modern-button sd-modern-button--primary sd-modern-button--x-large" :loading="busy" :disabled="busy" @click="start">
        <template #prepend><b-order-processing-icon name="play" :size="20" class="service-turn" /></template>{{ $t("order_service.progress.start") }}
      </v-btn>
      <v-btn v-if="canFinish" :variant="stage === 'ready' || open_works.length ? 'outlined' : 'flat'" :color="stage === 'active' && !open_works.length ? 'primary' : undefined" class="sd-modern-button" :class="{ 'sd-modern-button--x-large': stage === 'active', 'sd-modern-button--primary': stage === 'active' && !open_works.length }" :loading="busy" :disabled="busy" @click="finish_dialog = true">
        <template #prepend><b-order-processing-icon name="flag" :size="20" /></template>{{ $t("order_service.progress.finish") }}
      </v-btn>
    </div>

    <dl v-else-if="stage === 'completed' && results.length" class="service-progress__results">
      <div v-for="result in results" :key="result.key">
        <dt>{{ $t("order_service.progress.result." + result.key) }}</dt>
        <dd>{{ result.value }}</dd>
      </div>
    </dl>

    <div v-else-if="stage === 'canceled' || stage === 'rejected'" class="service-progress__stage service-progress__stage--stopped">
      <span class="service-progress__stop"><b-order-processing-icon name="ban" :size="19" /></span>
      <div>
        <h3>{{ $t("order_service.progress." + stage) }}</h3>
        <p>{{ stopped_at && stopped_at + ". " }}{{ $t(`order_service.progress.${stage}_text`) }}</p>
      </div>
    </div>

    <!-- ━━━━━━━━━━━━━━━━ Work of each service ━━━━━━━━━━━━━━━━ -->
    <section v-for="group in groups" :key="group.vendor_order?.id ?? 'shop'" class="service-progress__group">
      <b-order-service-vendor v-if="marketplace" :shop="shop" :vendor-order="group.vendor_order" :note="vendorNote(group)">
        <span v-if="group.tracked.length" class="service-progress__share">
          <b-order-service-meter :values="group.tracked.map((work) => work.share)" />
          <span class="service-muted">{{ $t("order_service.progress.services_done", { done: $n(group.tracked.filter((work) => work.finished).length), total: $n(group.tracked.length) }, group.tracked.length) }}</span>
        </span>
        <span v-if="group.vendor_order && stage === 'active'" class="service-status"><span class="service-dot service-dot--info" aria-hidden="true"></span>{{ $t(ServiceOrderStates[group.vendor_order.delivery_state]?.name ?? "global.delivery_state.check_queue") }}</span>
      </b-order-service-vendor>

      <!-- The services of one vendor are branches of its logo. -->
      <div class="service-progress__rows" :class="{ 'service-tree': marketplace }">
        <!-- A folded row opens with a click anywhere; an open one folds from its image, title or arrow. -->
        <article v-for="work in group.tracked" :key="work.item.id" class="service-progress__row" :class="expanded(work) ? 'service-progress__row--open' : 'service-press service-press--row'" @click="expanded(work) || toggle(work)">
          <div class="service-progress__who service-press" @click.stop="toggle(work)">
            <img class="service-thumb no-inv" :src="getProductImage(work.item.product_id, IMAGE_SIZE_SMALL)" alt="" />
            <div>
              <span class="service-name">{{ work.item.product?.title }}</span>
              <!-- "Saved" takes the place of this line for a moment, so nothing moves under the pointer. -->
              <div class="service-progress__about" :class="{ 'service-progress__about--saved': saved === work.item.id }">
                <span class="service-muted">{{ about(work) }}</span>
                <span role="status"><span v-if="saved === work.item.id"><b-order-processing-icon name="check" :size="14" />{{ $t("order_service.progress.saved") }}</span></span>
              </div>
              <div v-if="expanded(work) && work.tasks.length" class="service-progress__segments">
                <b-order-service-meter :values="work.tasks.map((task) => task.progress)" />
                <span class="service-muted">{{ $t("order_service.progress.tasks_done", { done: $n(work.done), total: $n(work.tasks.length) }, work.tasks.length) }}</span>
              </div>
            </div>
          </div>
          <div class="service-progress__end">
            <b-order-step-status v-if="work.finished" status="complete" />
            <v-btn icon variant="text" class="service-progress__toggle" :aria-expanded="expanded(work)" :aria-label="$t(expanded(work) ? 'order_service.close' : 'order_service.open', { title: work.item.product?.title })" @click.stop="toggle(work)">
              <b-order-processing-icon name="chevron" :size="18" :class="{ 'rotate-180': expanded(work) }" />
            </v-btn>
          </div>
          <b-order-service-overview v-if="!expanded(work)" class="service-progress__overview" :work="work" :currency="basket.currency" :now="now" :vendor="vendor" />
          <div v-else class="service-progress__work">
            <b-order-service-rental v-if="work.rental" :shop="shop" :basket="basket" :item="work.item" :now="now" :vendor="vendor" :mark-saved="markSaved" />
            <b-order-service-task-checklist v-else :shop="shop" :basket="basket" :item="work.item" :vendor-id="vendor ? $route.params.vendor_id : null" :readonly="!trackable" :mark-saved="markSaved" />
          </div>
        </article>

        <div v-if="group.quiet.length" class="service-progress__quiet">
          <div>
            <span class="service-name">{{ $t("order_service.progress.quiet") }}</span>
            <span class="service-muted">{{ $t("order_service.progress.quiet_text") }}</span>
          </div>
          <ul>
            <li v-for="{ item } in group.quiet" :key="item.id">
              <img class="service-thumb no-inv" :src="getProductImage(item.product_id, IMAGE_SIZE_SMALL)" alt="" />
              <span>{{ item.product?.title }}<span class="service-muted">{{ allowance(item) }}</span></span>
            </li>
          </ul>
        </div>
      </div>
    </section>

    <b-order-service-finish-dialog v-model="finish_dialog" :works="open_works" @confirm="finish" />
  </b-order-service-card>
</template>

<script lang="ts">
import { Basket } from "@selldone/core-js";
import BOrderProcessingIcon from "../../icon/BOrderProcessingIcon.vue";
import BOrderStepStatus from "../../icon/BOrderStepStatus.vue";
import BOrderServiceCard from "../service/BOrderServiceCard.vue";
import BOrderServiceMeter from "../service/BOrderServiceMeter.vue";
import BOrderServiceVendor from "../service/BOrderServiceVendor.vue";
import BOrderServiceFinishDialog from "./BOrderServiceFinishDialog.vue";
import BOrderServiceOverview from "./BOrderServiceOverview.vue";
import BOrderServiceRental from "./BOrderServiceRental.vue";
import BOrderServiceSteps from "./BOrderServiceSteps.vue";
import BOrderServiceTaskChecklist from "./BOrderServiceTaskChecklist.vue";
import { factLine, leftToBill, localMoment, serviceForm, serviceFormat, servicePrice, serviceSchedule, serviceWork, vendorGroups } from "../service/service-order";

const { CheckQueue, OrderConfirm, PreparingOrder, ToCustomer } = Basket.ServiceOrderStates;

export default {
  name: "BOrderDashboardServiceTasks",
  components: {
    BOrderProcessingIcon, BOrderServiceCard, BOrderServiceFinishDialog, BOrderServiceMeter,
    BOrderServiceOverview, BOrderServiceRental, BOrderServiceSteps, BOrderServiceTaskChecklist, BOrderServiceVendor, BOrderStepStatus,
  },
  emits: ["confirm-preparing", "confirm-finish", "set-price", "create-bill", "copy-link", "see-schedule", "see-items"],
  props: {
    shop: { type: Object, required: true },
    basket: { type: Object, required: true },
    /** The vendor panel: the vendor's own order and services. */
    vendor: { type: Boolean, default: false },
    readonly: { type: Boolean, default: false },
  },
  data: () => ({
    ServiceOrderStates: Basket.ServiceOrderStates,
    now: Date.now(),
    clock: null,
    busy: false,
    finish_dialog: false,
    /** Services opened or folded by hand; the others follow `expanded`. */
    opened: {},
    /** The item whose change was just saved, and the timer that clears it. */
    saved: null,
    saved_timer: null,
  }),
  mounted() {
    // Late returns and remaining times move while the page stays open.
    this.clock = setInterval(() => (this.now = Date.now()), 60000);
  },
  beforeUnmount() {
    clearInterval(this.clock);
    clearTimeout(this.saved_timer);
  },
  computed: {
    format() {
      return serviceFormat(this.getCurrentLanguage().full_locale, this.now);
    },
    paid() {
      return this.basket.status === Basket.Status.Payed.code && (!this.basket.service_deposit || this.basket.service_deposit.settled);
    },
    schedule() {
      return serviceSchedule(this.basket, this.now);
    },
    waiting() {
      return this.schedule.filter((entry) => entry.state === "pending");
    },
    stage() {
      if (this.basket.status === Basket.Status.Canceled.code) return "canceled";
      if (this.basket.reject) return "rejected";
      if (this.basket.service_deposit && (!this.paid || this.basket.withdraw)) return "steps";
      const state = this.basket.delivery_state;
      if (state === ToCustomer.code) return "completed";
      if (state === PreparingOrder.code) return "active";
      const onSite = this.vendor && this.basket.status === "Reserved";
      return state === OrderConfirm.code && (this.paid || onSite) && !this.waiting.length ? "ready" : "steps";
    },
    canFinish() {
      return !this.readonly && (this.stage === "active" || (this.vendor && this.stage === "ready"));
    },
    /** Tasks are updated from the payment on, also after the service is finished. */
    trackable() {
      return !this.readonly && this.paid && !this.basket.reject && !(this.basket.service_deposit && this.basket.withdraw) &&
        (this.vendor || this.writeShopAccess("ORDERS"));
    },

    works() {
      return this.basket.items.map((item) => serviceWork(item, this.basket.bills, this.now));
    },
    groups() {
      return vendorGroups(this.basket, this.works, (work) => work.item).map(({ vendor_order, rows }) => {
        const tracked = rows.filter((work) => work.rental || work.tasks.length);
        return { vendor_order, tracked, quiet: rows.filter((work) => !tracked.includes(work)) };
      });
    },
    marketplace() {
      return this.groups.some((group) => group.vendor_order);
    },
    total() {
      const sum = (read) => this.works.reduce((value, work) => value + read(work), 0);
      return { tasks: sum((work) => work.tasks.length), done: sum((work) => work.done), rentals: sum((work) => (work.rental ? 1 : 0)) };
    },
    /** How far the order is: its tasks, or its returns when nothing else is tracked. */
    meter() {
      const { tasks, done, rentals } = this.total;
      if (this.stage !== "active" && !done) return null;
      if (tasks) return { share: (done / tasks) * 100, text: this.$t("order_service.progress.tasks_of", { done: this.$n(done), total: this.$n(tasks) }, tasks) };
      if (!rentals) return null;
      const back = this.works.filter((work) => work.rental?.returned).length;
      return { share: (back / rentals) * 100, text: this.$t("order_service.progress.rentals_of", { done: this.$n(back), total: this.$n(rentals) }, rentals) };
    },
    late() {
      return this.works.filter((work) => work.rental?.late && !work.rental.returned).length;
    },
    open_works() {
      return this.works.filter((work) => !work.finished).map((work) => {
        const { rental } = work;
        if (!rental) return { work, late: false, text: this.$t("order_service.finish.tasks_open", { open: this.$n(work.tasks.length - work.done), total: this.$n(work.tasks.length) }, work.tasks.length) };
        if (rental.returned) return { work, late: false, text: this.$t("order_service.finish.deposit_open", { amount: this.format.money(rental.deposit.amount, rental.deposit.currency || this.basket.currency) }) };
        return { work, late: !!rental.late, text: this.$t("order_service.finish." + (rental.picked ? "not_returned" : "not_picked_up")) + (rental.late ? ", " + this.$t("order_service.rental.late", { time: this.format.duration(rental.late) }) : "") };
      });
    },

    subtitle() {
      if (this.stage === "completed" && this.basket.delivery_at) return this.$t("order_service.progress.sub_finished", { date: this.format.moment(this.here(this.basket.delivery_at)) });
      if (this.vendor && this.basket.status === "Reserved") return this.$t("order_service.progress.sub_reserved");
      return this.$t("order_service.progress." + (this.vendor ? "sub_vendor" : "sub"));
    },
    end_status() {
      const t = (key, values, count) => this.$t("order_service.progress." + key, values, count);
      if (this.stage === "canceled" || this.stage === "rejected") return null;
      if (this.stage === "completed") return { tone: "ok", text: t("completed") };
      if (this.late) return { tone: "bad", text: t("late", { count: this.$n(this.late) }, this.late) };
      if (this.vendor && this.total.tasks) return { tone: "info", text: t("tasks_done", { done: this.$n(this.total.done), total: this.$n(this.total.tasks) }, this.total.tasks) };
      return this.stage === "active" ? { tone: "info", text: t("in_progress") } : { tone: "off", text: t("not_started") };
    },
    stopped_at() {
      return this.stage === "canceled" && this.basket.reject_at ? this.format.moment(this.here(this.basket.reject_at)) : "";
    },
    stage_text() {
      const t = (key) => this.$t("order_service.progress." + key);
      if (this.stage === "active" && this.open_works.length) return t(this.vendor && this.trackable ? "active_text_vendor" : "active_text");
      if (this.stage === "active") return [this.total.tasks && t("tasks_complete"), this.total.rentals && t("rentals_back"), t("all_done_text")].filter(Boolean).join(" ");
      const first = this.schedule.find((entry) => entry.state === "confirmed" && entry.from);
      return t(this.paid ? "ready_text" : "ready_reserved") + (first
        ? " " + this.$t("order_service.progress.first", { service: first.item.product?.title, date: this.format.moment(first.from) }) : "");
    },
    results() {
      const rentals = this.works.filter((work) => work.rental);
      const deposits = rentals.map((work) => work.rental.deposit).filter((deposit) => deposit?.status === "returned");
      const of = (done, total) => this.$t("order_service.progress.of", { done: this.$n(done), total: this.$n(total) });
      const money = (read) => this.format.money(deposits.reduce((sum, deposit) => sum + Number(read(deposit) ?? 0), 0), deposits[0].currency || this.basket.currency);
      return [
        this.total.tasks && { key: "tasks", value: of(this.total.done, this.total.tasks) },
        rentals.length && { key: "rentals", value: of(rentals.filter((work) => work.rental.returned).length, rentals.length) },
        deposits.length && { key: "deposits", value: money((deposit) => deposit.returned) },
        deposits.some((deposit) => deposit.kept > 0) && { key: "kept", value: money((deposit) => deposit.kept) },
      ].filter(Boolean);
    },

    // ━━━━━━━━━ Before the service can start ━━━━━━━━━
    steps() {
      const t = (key, values, count) => this.$t("order_service.progress." + key, values, count);
      const money = (amount) => this.format.money(Number(amount), this.basket.currency);
      const { basket } = this;
      const deposit = basket.service_deposit;
      const list = [];
      if (deposit && basket.withdraw) return [{ key: "withdraw", done: false, text: this.$t("order_service.deposit.stopped") }];
      if (deposit) {
        list.push({ key: "deposit", done: deposit.paid, text: money(deposit.amount) });
      } else if (this.paid) {
        const at = basket.payment?.payment_at ?? basket.reserved_at;
        const day = at && this.here(at).day;
        list.push({ key: "paid", done: true, text: this.format.list([basket.payment?.amount && money(basket.payment.amount), day && this.format.span(day, day)]) });
      } else {
        const missing = basket.items.find((item) => servicePrice(item, basket) === null);
        const bill = basket.bills?.find((row) => row.status === "PENDING");
        list.push(missing
          ? { key: "price", done: false, text: t("price_text"), action: t("price_action"), go: () => this.$emit("set-price", missing) }
          : { key: "priced", done: true, text: t("before_tax", { amount: money(basket.price) }) });
        list.push(bill || (!missing && leftToBill(basket) <= 0)
          ? { key: "payment", done: false, text: bill ? t("bill_sent", { amount: money(bill.price) }) : t("payment_text"), action: this.$t("order_service.details.copy_link"), icon: "copy", go: () => this.$emit("copy-link") }
          : { key: "bill", done: false, text: t("bill_text"), action: t("bill_action"), go: () => this.$emit("create-bill") });
      }
      const reservations = basket.items.filter((item) => ["pending", "confirmed"].includes(item.service_reservation?.status)).length;
      const [first] = this.waiting;
      if (first) {
        const { from, to } = first;
        list.push({
          key: reservations > 1 ? "approve" : "approve_one", done: false,
          text: reservations > 1 ? t("approve_text", { waiting: this.$n(this.waiting.length), total: this.$n(reservations) }, this.waiting.length) : from ? this.format.span(from.day, (to ?? from).day) : "",
          action: reservations > 1 && this.waiting.length === 1 ? t("approve_named", { service: first.item.product?.title }) : t("approve_action"), go: () => this.$emit("see-schedule"),
        });
      } else if (reservations && (this.paid || deposit?.paid)) list.push({ key: "approved", done: true, text: t("of", { done: this.$n(reservations), total: this.$n(reservations) }) });
      list.push({ key: "confirm", done: basket.delivery_state !== CheckQueue.code, text: t(this.paid || deposit?.paid ? "confirm_text" : "confirm_later"), action: t("confirm_action"), go: () => this.$emit("see-items") });
      if (deposit) list.push({
        key: "balance", done: deposit.settled, text: money(deposit.remaining),
        action: deposit.bill_id ? this.$t("order_service.details.copy_link") : null, icon: "copy", go: () => this.$emit("copy-link"),
      });
      list.push({ key: "start", done: false, text: this.format.list([
        this.total.tasks && this.$t("order_service.tasks", { count: this.$n(this.total.tasks) }, this.total.tasks),
        this.total.rentals && t("rentals", { count: this.$n(this.total.rentals) }, this.total.rentals),
      ]) });
      return list;
    },
  },
  methods: {
    /** Work in hand is open, everything else is one line, until somebody folds or opens it. */
    expanded(work) {
      return this.opened[work.item.id] ?? (!work.finished && (this.vendor || !!work.rental?.picked || ["active", "completed"].includes(this.stage)));
    },
    toggle(work) {
      this.opened[work.item.id] = !this.expanded(work);
    },
    /** Passed down as a function: finishing the last task folds the row, and an unmounted child cannot emit. */
    markSaved(item, saved = true) {
      clearTimeout(this.saved_timer);
      this.saved = saved ? item.id : null;
      if (saved) this.saved_timer = setTimeout(() => (this.saved = null), 2500);
    },
    /** Order dates have no service time zone; they are read in the reader's own. */
    here(date) {
      return localMoment(new Date(date), Intl.DateTimeFormat().resolvedOptions().timeZone);
    },
    vendorNote({ vendor_order, tracked, quiet }) {
      const count = tracked.length + quiet.length;
      if (this.stage === "completed") return this.$t("order_service.services", { count: this.$n(count) }, count);
      if (!vendor_order) return this.$t("order_service.vendor.own");
      return this.$t(vendor_order.vendor?.access ? "order_service.vendor.updates" : "order_service.vendor.you_update");
    },
    typeLabel(item) {
      const type = item.product?.outputs?.type;
      return type ? this.$t(`global.ServiceTypes.${type}.title`) : "";
    },
    /** The line under a service: its room, or its type when nothing says more, and its time. */
    about({ item, rental }) {
      const entry = this.schedule.find((row) => row.item === item);
      const room = item.service_reservation?.room_title;
      if (rental || !entry) return room || this.typeLabel(item);
      if (entry.state === "ask") return factLine([room || this.typeLabel(item), this.$t("order_service.schedule.state.ask")]);
      const { from, to } = entry;
      return to && to.day !== from.day ? factLine([room || this.typeLabel(item), this.format.span(from.day, to.day)]) : factLine([room, this.format.moment(from)]);
    },
    /** What a service without work gives the customer, "30 days" or "1,000 units". */
    allowance(item) {
      const form = serviceForm(item);
      const value = (key) => Number(item.service_item?.[key] ?? item.product?.outputs?.[key] ?? 0);
      if (form.includes("subscription")) return this.$t("global.service.cart.days", { count: this.$n(value("subscription")) }, value("subscription"));
      if (form.includes("charge")) return this.$t("order_service.details.units", { count: this.$n(value("charge")) }, value("charge"));
      return "";
    },

    start() {
      if (this.readonly || this.busy || this.stage !== "ready") return;
      this.busy = true;
      this.$emit("confirm-preparing", { callback: () => (this.busy = false) });
    },
    finish() {
      // The order may have changed while the dialog was open.
      if (this.busy || !this.canFinish) return;
      this.busy = true;
      this.$emit("confirm-finish", { callback: () => (this.busy = false) });
    },
  },
};
</script>

<style lang="scss" scoped>
.service-progress {
  &__stage {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 16px 28px;
    padding: 18px 20px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 12px;
    background: var(--sd-modern-inset);
    > div { flex: 1 1 380px; min-width: 0; }
    h3 { margin: 0; font-family: inherit; font-size: 16px; font-weight: 500; line-height: 23px; letter-spacing: 0; }
    p { margin: 2px 0 0; color: var(--sd-modern-muted); }
    > .v-btn--variant-outlined { border-color: var(--service-line-strong); }
  }
  &__stage--stopped { justify-content: flex-start; gap: 14px; padding: 16px 18px; > div { flex-basis: 200px; } }
  &__stop {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: color-mix(in srgb, rgb(var(--v-theme-error)) 11%, rgb(var(--v-theme-surface)));
    color: var(--service-bad);
  }
  &__meter {
    display: flex;
    align-items: center;
    gap: 12px;
    max-width: 460px;
    margin-block-start: 12px;
    > span { flex: 1; height: 8px; overflow: hidden; border-radius: 8px; background: rgba(var(--v-theme-on-surface), 0.12); }
    i { display: block; height: 100%; border-radius: 8px; background: rgb(var(--v-theme-success)); transition: inline-size 0.2s; }
    strong { font-size: 13px; font-weight: 500; line-height: 18px; white-space: nowrap; }
  }
  &__results {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    overflow: hidden;
    margin: 0;
    border: 1px solid var(--sd-modern-border);
    border-radius: 12px;
    background: var(--sd-modern-inset);
    // The hairlines sit between the tiles for any number of rows.
    > div { padding: 14px 18px; box-shadow: -1px -1px 0 var(--sd-modern-border); }
    dt { color: var(--sd-modern-muted); font-size: 13px; font-weight: 400; line-height: 19px; }
    dd { margin: 0; font-size: 20px; font-weight: 600; line-height: 28px; }
  }

  &__group { margin-block-start: 14px; &:first-of-type:first-child { margin-block-start: 0; } }
  &__rows > * + * { border-block-start: 1px solid var(--sd-modern-border); }
  &__share { display: flex; align-items: center; gap: 10px; white-space: nowrap; > :first-child { width: 96px; } & + .service-status { margin-inline-start: 8px; } }
  // Both states share the image, name and arrow, so opening a row moves nothing.
  &__row {
    display: grid;
    grid-template: "who body end" / 262px minmax(0, 1fr) auto;
    gap: 0 24px;
    padding-block: 10px;
    padding-inline: 12px 8px;
    &--open { padding-block-end: 18px; }
  }
  &__who { grid-area: who; display: flex; align-self: start; gap: 12px; min-width: 0; > div { flex: 1; min-width: 0; } }
  &__about {
    display: grid;
    > * { grid-area: 1 / 1; min-width: 0; }
    [role="status"] { display: flex; }
    [role="status"] > span { display: inline-flex; align-items: center; gap: 5px; color: var(--service-ok); font-size: 12.5px; font-weight: 500; line-height: 18px; animation: service-progress-saved 0.2s; }
    &--saved > .service-muted { opacity: 0; }
    @media (prefers-reduced-motion: reduce) { [role="status"] > span { animation: none; } }
  }
  &__overview, &__work { grid-area: body; min-width: 0; }
  &__work { padding-block-start: 6px; }
  &__end { grid-area: end; display: flex; align-items: center; align-self: start; gap: 10px; padding-block-start: 3px; }
  &__toggle.v-btn { --v-btn-height: 28px; flex: none; width: 32px; height: 32px; border-radius: 8px; }
  &__segments { max-width: 190px; margin-block-start: 9px; > :first-child { margin-block-end: 5px; } }

  &__quiet {
    --branch-y: 24px;
    display: grid;
    grid-template-columns: 262px minmax(0, 1fr);
    align-items: center;
    gap: 10px 24px;
    padding: 14px 12px 4px;
    > div { display: grid; }
    ul { display: flex; flex-wrap: wrap; gap: 10px 22px; margin: 0; padding: 0; list-style: none; }
    li { display: inline-flex; align-items: center; gap: 9px; > span { display: grid; line-height: 18px; } }
    .service-thumb { width: 30px; height: 30px; border-radius: 7px; }
  }

  @container service-card (max-width: 760px) {
    &__quiet { grid-template-columns: minmax(0, 1fr); }
    &__row { grid-template: "who end" "body body" / minmax(0, 1fr) auto; gap: 8px 4px; }
    &__overview { padding-inline-start: 54px; }
  }
  @container service-card (max-width: 640px) {
    &__stage { padding: 14px; > div { flex-basis: 230px; } > .v-btn { width: 100%; } }
    &__share { display: none; }
    &__row { padding: 10px 0; &--open { padding-block-end: 16px; } }
    &__quiet { padding: 14px 0 2px; }
    &__end { padding: 0; }
    &__toggle.v-btn { width: 44px; max-width: none; height: 44px; margin-inline-end: -10px; }
  }
}
@keyframes service-progress-saved { from { opacity: 0; } }
</style>
