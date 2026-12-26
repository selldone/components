<template>
  <!-- One rental: where the item is, the one next action, and the deposit. -->
  <div class="b-order-service-rental">
    <ol>
      <li v-for="node in journey" :key="node.key" :class="'b-order-service-rental__' + node.state">
        <span class="b-order-service-rental__mark"><b-order-processing-icon :name="node.state === 'done' ? 'check' : node.icon" :size="16" :class="{ 'service-turn': node.state !== 'done' }" /></span>
        <div>
          <strong>{{ node.title }}</strong>
          <span v-for="line in node.lines" :key="line"><bdi>{{ line }}</bdi></span>
        </div>
      </li>
    </ol>

    <p v-if="vendor" class="service-note b-order-service-rental__hint"><b-order-processing-icon name="info" :size="17" />{{ $t("order_service.rental.shop_records") }}</p>

    <div v-else-if="editable && !form" class="b-order-service-rental__actions">
      <v-btn v-if="!rental.picked" variant="flat" color="primary" class="sd-modern-button sd-modern-button--primary service-button" :loading="busy === 'picked_up'" :disabled="!!busy" @click="send({ action: 'picked_up' })">
        <template #prepend><b-order-processing-icon name="hand-over" :size="18" class="service-turn" /></template>{{ m("mark_picked_up") }}
      </v-btn>
      <v-btn v-else-if="!rental.returned" variant="flat" color="primary" class="sd-modern-button sd-modern-button--primary service-button" :loading="busy === 'returned'" :disabled="!!busy" @click="send({ action: 'returned' })">
        <template #prepend><b-order-processing-icon name="hand-back" :size="18" class="service-turn" /></template>{{ m("mark_returned") }}
      </v-btn>
      <v-btn v-if="!rental.returned && rental.end_local" variant="outlined" class="sd-modern-button service-button service-button--soft" :disabled="!!busy" @click="openForm('extend')">
        <template #prepend><b-order-processing-icon name="extend" :size="18" /></template>{{ m("extend") }}
      </v-btn>
      <v-btn
        v-if="deposit_action"
        :variant="returning_deposit ? 'flat' : 'outlined'"
        :color="returning_deposit ? 'primary' : undefined"
        class="sd-modern-button service-button"
        :class="returning_deposit ? 'sd-modern-button--primary' : 'service-button--soft'"
        :disabled="!!busy"
        @click="openForm(deposit_action)"
      >
        <template #prepend><b-order-processing-icon name="shield" :size="18" /></template>{{ holding_deposit ? $t("order_service.rental.deposit") : m(deposit_action) }}
      </v-btn>
      <v-btn v-if="rental.picked" variant="text" class="service-link b-order-service-rental__undo" :loading="busy === 'undo'" :disabled="!!busy" @click="undo">
        <template #prepend><b-order-processing-icon name="undo" :size="17" /></template>{{ m(rental.returned ? "undo_return" : "undo_pickup") }}
      </v-btn>
    </div>

    <form v-else-if="editable" class="b-order-service-rental__form" @submit.prevent="submit">
      <h4>{{ m(form === "extend" ? "extend_title" : form + "_title") }}</h4>
      <p v-if="form !== 'deposit_request' && form !== 'deposit_collect'">{{ m(form === "extend" ? "extend_help" : "deposit_return_help") }}</p>

      <template v-if="form === 'extend'">
        <div class="b-order-service-rental__pair">
          <label class="service-field"><span>{{ m("new_return") }}</span><input v-model="extension.date" type="date" :min="rental.end_local.end" required /><bdi v-if="extension.date" aria-hidden="true">{{ format.date({ day: dayIndex(extension.date), hour: null }) }}</bdi></label>
          <label v-if="hourly" class="service-field">
            <span>{{ m("new_return_hour") }}</span>
            <select v-model.number="extension.hour" class="b-order-service-rental__select">
              <option v-for="hour in return_hours" :key="hour" :value="hour">{{ rentalClock(hour, locale) }}</option>
            </select>
          </label>
        </div>
        <label class="service-field">
          <span>{{ m("extension_price") }}</span>
          <span class="service-field__box service-field__box--money"><span>{{ symbol }}</span><input v-model.number="extension.price" type="number" min="0" step="any" inputmode="decimal" placeholder="0" @input="extension.edited = true" /><span>{{ basket.currency }}</span></span>
          <span class="service-muted">
            <template v-if="suggested > 0">{{ $t(hourly ? "order_service.rental.more_hours" : "order_service.rental.more_days", { count: $n(added) }, added) }}</template>
            {{ m("extension_price_help") }}
          </span>
        </label>
      </template>

      <template v-else-if="form === 'deposit_return'">
        <label class="service-field">
          <span>{{ m("returned_amount") }}</span>
          <span class="service-field__box service-field__box--money"><span>{{ symbol }}</span><input v-model.number="refund" type="number" min="0" :max="rental.deposit.amount" step="any" inputmode="decimal" required /><span>{{ deposit_currency }}</span></span>
          <span v-if="kept > 0" class="service-muted">{{ $t("order_service.rental.keep", { kept: money(kept), total: money(rental.deposit.amount) }) }}</span>
        </label>
        <label v-if="kept > 0" class="service-field">
          <span>{{ m("kept_note") }}</span>
          <input v-model="note" type="text" maxlength="300" />
          <span class="service-muted">{{ m("kept_note_help") }}</span>
        </label>
      </template>

      <template v-else>
        <label class="service-field">
          <span>{{ m("deposit_amount") }}</span>
          <span class="service-field__box service-field__box--money"><span>{{ symbol }}</span><input v-model.number="amount" type="number" min="0" step="any" inputmode="decimal" :required="!product_deposit" /><span>{{ basket.currency }}</span></span>
          <span v-if="product_deposit && !rental.deposit" class="service-muted">{{ m("deposit_default") }}</span>
        </label>
        <label v-if="form === 'deposit_request'" class="b-order-service-rental__check"><input v-model="bill" type="checkbox" /><span>{{ m("deposit_bill") }}</span></label>
      </template>

      <footer>
        <v-btn variant="outlined" class="sd-modern-button service-button service-button--soft" :disabled="!!busy" @click="form = null">{{ $t("global.actions.cancel") }}</v-btn>
        <v-btn type="submit" variant="flat" color="primary" class="sd-modern-button sd-modern-button--primary service-button" :loading="!!busy" :disabled="!!busy || !valid">
          <template #prepend><b-order-processing-icon :name="form === 'extend' ? 'extend' : 'shield'" :size="18" /></template>
          {{ form === "extend" ? m("confirm_extend") : form === "deposit_return" ? $t("order_service.rental.mark_returned", { amount: money(refund || 0) }) : m(form) }}
        </v-btn>
      </footer>
    </form>
  </div>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import { Currency } from "@selldone/core-js/enums/payment/Currency";
import BOrderProcessingIcon from "../../icon/BOrderProcessingIcon.vue";
import { isHourlyRental, rentalClock, rentalHours, rentalUnits, unitsBetween } from "../../../../storefront/product/service/service-rental";
import { dayIndex, dayString, rentalDepositAmount, rentalJourney, rentalWork, serviceFormat } from "../service/service-order";

export default {
  name: "BOrderServiceRental",
  components: { BOrderProcessingIcon },
  props: {
    shop: { type: Object, required: true },
    basket: { type: Object, required: true },
    item: { type: Object, required: true },
    now: { type: Number, required: true },
    /** The vendor panel shows the rental; the shop records its steps. */
    vendor: { type: Boolean, default: false },
    /** Tells the row that the step is saved. */
    markSaved: { type: Function, required: true },
  },
  data: () => ({
    form: null,
    busy: null,
    extension: { date: "", hour: 24, price: "", edited: false },
    amount: "",
    bill: true,
    refund: "",
    note: "",
  }),
  computed: {
    locale() {
      return this.getCurrentLanguage().full_locale;
    },
    format() {
      return serviceFormat(this.locale, this.now);
    },
    rental() {
      return rentalWork(this.item, this.basket.bills, this.now);
    },
    outputs() {
      return this.item.product?.outputs ?? {};
    },
    hourly() {
      return isHourlyRental(this.outputs);
    },
    editable() {
      if (this.basket.service_deposit && (!this.basket.service_deposit.settled || this.basket.withdraw)) return false;
      return !!this.item.service_item?.id && !this.basket.reject && !["Open", "Canceled"].includes(this.basket.status) && this.writeShopAccess("ORDERS");
    },

    // ━━━━━━━━━ Pickup → return → deposit ━━━━━━━━━
    journey() {
      return rentalJourney({ item: this.item, rental: this.rental, currency: this.basket.currency, vendor: this.vendor, now: this.now }, this.format, this.$t);
    },
    deposit_action() {
      const { deposit, holding } = this.rental;
      if (!deposit) return "deposit_request";
      return deposit.status === "returned" ? null : holding ? "deposit_return" : "deposit_collect";
    },
    /** Giving the deposit back is the next step once the item is back. */
    returning_deposit() {
      return !!this.rental.returned && this.deposit_action === "deposit_return";
    },
    /** The deposit waits for the return; settling it early stays possible. */
    holding_deposit() {
      return !this.rental.returned && this.deposit_action === "deposit_return";
    },
    /** An empty amount uses it, converted to the order's currency. */
    product_deposit() {
      return this.outputs.rental?.deposit > 0;
    },
    symbol() {
      return Currency[this.form === "deposit_return" ? this.deposit_currency : this.basket.currency]?.unicode;
    },
    deposit_currency() {
      return this.rental.deposit?.currency || this.basket.currency;
    },

    // ━━━━━━━━━ Extension ━━━━━━━━━
    return_hours() {
      const [open, close] = rentalHours(this.outputs);
      return Array.from({ length: close - open }, (_, index) => open + 1 + index);
    },
    added() {
      if (!this.rental.end_local || !this.extension.date) return 0;
      return unitsBetween(this.rental.end_local, { end: this.extension.date, to_hour: this.hourly ? this.extension.hour : null }, this.hourly);
    },
    /** The line price spread over its original length, for each added day or hour. */
    suggested() {
      const units = rentalUnits(this.outputs, this.item.preferences);
      if (!units || this.added <= 0) return 0;
      return Math.round((Number(this.item.price) / units) * this.added * this.item.count * 100) / 100;
    },
    kept() {
      return this.refund === "" ? 0 : Math.round((Number(this.rental.deposit?.amount ?? 0) - Number(this.refund)) * 1e4) / 1e4;
    },
    valid() {
      if (this.form === "extend") return this.added > 0 && !(Number(this.extension.price) < 0);
      if (this.form === "deposit_return") return this.refund !== "" && Number(this.refund) >= 0 && this.kept >= 0;
      return Number(this.amount) > 0 || (this.amount === "" && this.product_deposit);
    },
  },
  watch: {
    suggested(value) {
      if (!this.extension.edited) this.extension.price = value || "";
    },
  },
  methods: {
    dayIndex,
    rentalClock,
    m(key) {
      return this.$t("order_service.rental.action." + key);
    },
    money(amount) {
      return this.format.money(Number(amount), this.deposit_currency);
    },
    openForm(form) {
      const { deposit, end_local } = this.rental;
      if (form === "extend") {
        // Starts one day or one hour after the current return.
        const later = this.hourly && end_local.to_hour < this.return_hours.at(-1);
        this.extension = {
          date: later ? end_local.end : dayString(dayIndex(end_local.end) + 1),
          hour: later ? end_local.to_hour + 1 : this.return_hours[0],
          price: "", edited: false,
        };
        this.extension.price = this.suggested || "";
      }
      this.amount = rentalDepositAmount(this.item, this.basket.currency) || "";
      this.bill = true;
      this.refund = deposit?.amount ?? "";
      this.note = deposit?.note ?? "";
      this.form = form;
    },
    undo() {
      this.send({ action: this.rental.returned ? "returned" : "picked_up", at: null }, "undo");
    },
    submit() {
      if (!this.valid) return;
      const amount = this.amount === "" ? undefined : Number(this.amount);
      this.send({
        extend: () => ({ action: "extend", end: this.extension.date, ...(this.hourly ? { to_hour: this.extension.hour } : {}), price: Number(this.extension.price) || 0 }),
        deposit_request: () => ({ action: "deposit", deposit_status: "requested", amount, bill: this.bill }),
        deposit_collect: () => ({ action: "deposit", deposit_status: "collected", amount }),
        deposit_return: () => ({ action: "deposit", deposit_status: "returned", returned_amount: Number(this.refund), note: (this.kept > 0 && this.note.trim()) || null }),
      }[this.form]());
    },
    async send(body, busy = body.action) {
      if (this.busy || !this.editable) return;
      const { basket, item } = this;
      this.busy = busy;
      try {
        const { data } = await axios.put(window.API.PUT_SERVICE_RENTAL(this.shop.id, basket.id, item.id), body);
        if (data.error) {
          NotificationService.showErrorAlert(null, data.error_msg);
          return;
        }
        item.service_item = data.service_item;
        if (data.service_reservation) item.service_reservation = data.service_reservation;
        if (data.bill && Array.isArray(basket.bills)) basket.bills.push(data.bill);
        this.form = null;
        this.markSaved(item);
      } catch (error) {
        NotificationService.showLaravelError(error);
      } finally {
        this.busy = null;
      }
    },
  },
};
</script>

<style lang="scss" scoped>
.b-order-service-rental {
  ol { display: grid; grid-template-columns: repeat(auto-fit, minmax(0, 1fr)); grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); margin: 0; padding: 0; list-style: none; }
  li {
    --line: rgba(var(--v-theme-on-surface), 0.14);
    position: relative;
    min-width: 0;
    // The line to the next step.
    &:not(:last-child)::before { content: ""; position: absolute; inset-inline: 36px 6px; inset-block-start: 14px; height: 2px; background: var(--line); }
    > div { display: grid; padding-block-start: 7px; padding-inline-end: 12px; font-size: 12.5px; line-height: 18px; overflow-wrap: anywhere; }
    > div > span + span { color: var(--sd-modern-muted); }
  }
  strong { font-size: 13.5px; font-weight: 500; line-height: 19px; }
  &__mark {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    flex: none;
    width: 30px;
    height: 30px;
    border: 1.5px solid rgba(var(--v-theme-on-surface), 0.24);
    border-radius: 50%;
    background: rgb(var(--v-theme-surface));
    color: var(--sd-modern-muted);
  }
  &__done { --line: color-mix(in srgb, rgb(var(--v-theme-success)) 55%, rgb(var(--v-theme-surface))) !important; .b-order-service-rental__mark { border-color: transparent; background: var(--service-ok); color: rgb(var(--v-theme-surface)); } }
  &__done:has(+ &__wait) { --line: rgba(var(--v-theme-on-surface), 0.14) !important; }
  &__done:has(+ &__late) { --line: color-mix(in srgb, rgb(var(--v-theme-error)) 45%, rgb(var(--v-theme-surface))) !important; }
  &__now &__mark { border-color: transparent; background: rgb(var(--v-theme-on-surface)); color: rgb(var(--v-theme-surface)); }
  &__late {
    .b-order-service-rental__mark { border-color: transparent; background: var(--service-bad); color: rgb(var(--v-theme-surface)); }
    strong, div > span + span { color: var(--service-bad) !important; }
  }
  &__wait strong { color: var(--sd-modern-muted); font-weight: 400; }

  &__hint.service-note { margin-block-start: 14px; }
  &__actions { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 10px; margin-block-start: 14px; }
  &__undo.service-link.v-btn { min-height: 42px; margin-inline-start: 4px; color: var(--sd-modern-muted); }

  &__form {
    display: grid;
    gap: 14px;
    margin-block-start: 14px;
    padding: 16px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 12px;
    background: var(--sd-modern-inset);
    h4 { margin: 0; font-family: inherit; font-size: 14px; font-weight: 500; line-height: 20px; letter-spacing: 0; }
    > p { margin: -12px 0 0; color: var(--sd-modern-muted); }
    footer { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; margin-block-start: 2px; }
  }
  &__pair { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }
  &__select { height: 44px; padding: 0 12px; border: 1px solid rgba(var(--v-theme-on-surface), 0.22); border-radius: 9px; background: rgb(var(--v-theme-surface)); color: inherit; font: inherit; font-size: 14px; }
  &__check { display: flex; align-items: center; gap: 10px; min-height: 40px; margin-block: -6px; font-size: 14px; line-height: 20px; cursor: pointer; > input { width: 20px; height: 20px; margin: 0; accent-color: rgb(var(--v-theme-primary)); } }

  @container service-card (max-width: 640px) {
    ol { display: flex; flex-direction: column; gap: 12px; }
    li {
      display: flex;
      gap: 12px;
      &:not(:last-child)::before { inset-inline: 14px auto; inset-block: 32px -10px; width: 2px; height: auto; }
      > div { padding: 0; }
    }
    &__actions > .sd-modern-button--primary, &__form footer > .v-btn { width: 100%; }
    &__form footer { flex-direction: column-reverse; }
  }
}
</style>
