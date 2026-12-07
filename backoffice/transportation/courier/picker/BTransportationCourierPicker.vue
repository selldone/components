<!--
  - Copyright (c) 2023-2026. Selldone® Business OS™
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

<!--
  Give an open own-courier job to a courier of the method, or move it to another one. Lists the
  method's couriers with their status now and the jobs they hold against their limit; the server
  re-checks the job and the courier under a lock. Shop dashboard only (copy: `courier_page.picker`),
  so keep it out of vendor and role panels.
-->
<template>
  <v-dialog
    :model-value="modelValue"
    max-width="560"
    scrollable
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <v-card class="b-courier-picker text-start" rounded="xl">
      <v-card-title class="b-courier-picker__head">
        <v-icon aria-hidden="true">{{ reassign ? "swap_horiz" : "person_add" }}</v-icon>
        <div>
          <h2>{{ $t(reassign ? "courier_page.picker.title_reassign" : "courier_page.picker.title_assign") }}</h2>
          <p>{{ $t("courier_page.picker.subtitle", { order: orderCode }) }}</p>
        </div>
      </v-card-title>

      <v-card-text class="b-courier-picker__body">
        <v-text-field
          v-if="persons.length > 6"
          v-model="search"
          :placeholder="$t('courier_page.picker.search')"
          class="mb-2"
          clearable
          density="compact"
          hide-details
          prepend-inner-icon="search"
          variant="outlined"
        />
        <u-loading-progress v-if="busy" />
        <p v-else-if="!persons.length" class="b-courier-picker__empty" role="status">
          {{ $t("courier_page.picker.empty") }}
        </p>
        <div v-else role="radiogroup" :aria-label="$t('courier_page.picker.title_assign')">
          <label
            v-for="row in rows"
            :key="row.person.id"
            :class="{ 'b-courier-picker__row--off': row.disabled, 'b-courier-picker__row--on': selected === row.person.id }"
            class="b-courier-picker__row"
          >
            <input
              v-model="selected"
              :disabled="row.disabled"
              :value="row.person.id"
              name="courier"
              type="radio"
            />
            <v-avatar :size="36" color="#eef0f3">
              <v-img :src="getUserAvatar(row.person.user_id)" :alt="row.name" />
            </v-avatar>
            <span class="b-courier-picker__who">
              <b>{{ row.name }}</b>
              <small>
                <i :class="row.dot" class="b-courier-picker__dot" aria-hidden="true"></i>
                {{ row.statusText }}
                <template v-if="row.vehicle"> · {{ row.vehicle }}</template>
              </small>
            </span>
            <span class="b-courier-picker__load">
              <span v-if="row.current" class="b-courier-picker__chip">{{ $t("courier_page.picker.current") }}</span>
              <span v-else :class="{ 'b-courier-picker__over': row.over }">{{ row.load }}</span>
              <small v-if="row.over && !row.current" class="b-courier-picker__over">{{ $t("courier_page.picker.over") }}</small>
            </span>
            <router-link
              :to="{ name: 'BPageTransportationCourierDashboard', params: { shop_id: shop.id, transportation_id: transportationId, person_id: row.person.id } }"
              :aria-label="$t('courier_page.picker.open_page', { name: row.name })"
              :title="$t('courier_page.picker.open_page', { name: row.name })"
              class="b-courier-picker__open"
              @click="$emit('update:modelValue', false)"
            ><v-icon size="18" aria-hidden="true">chevron_right</v-icon></router-link>
          </label>
        </div>
      </v-card-text>

      <div class="b-courier-picker__bar">
        <v-btn
          :to="{ name: 'BPageTransportationCouriers', params: { shop_id: shop.id, transportation_id: transportationId } }"
          class="sd-modern-button"
          prepend-icon="group"
          variant="text"
          @click="$emit('update:modelValue', false)"
        >{{ $t("courier_page.picker.manage") }}</v-btn>
        <v-spacer />
        <v-btn class="sd-modern-button" variant="text" @click="$emit('update:modelValue', false)">
          {{ $t("courier_page.picker.cancel") }}
        </v-btn>
        <v-btn
          :disabled="!canConfirm"
          :loading="busy_save"
          class="sd-modern-button"
          color="primary"
          variant="flat"
          @click="assign"
        >{{ $t(reassign ? "courier_page.picker.confirm_reassign" : "courier_page.picker.confirm_assign") }}</v-btn>
      </div>
    </v-card>
  </v-dialog>
</template>

<script lang="ts">
import { defineComponent, type PropType } from "vue";
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

const VEHICLES = ["foot", "bicycle", "motorbike", "car", "van"];

export default defineComponent({
  name: "BTransportationCourierPicker",
  props: {
    modelValue: { type: Boolean, default: false },
    shop: { type: Object, required: true },
    transportationId: { type: [Number, String], required: true },
    /** The job: { id, person_id }. */
    transportationOrder: { type: Object as PropType<{ id: number; person_id?: number | null }>, required: true },
    orderCode: { type: String, default: "" },
  },
  emits: ["update:modelValue", "assigned"],
  data() {
    return {
      persons: [] as any[],
      search: "",
      selected: null as number | null,
      busy: false,
      busy_save: false,
      load_id: 0,
    };
  },
  computed: {
    reassign(): boolean {
      return !!this.transportationOrder.person_id;
    },
    rows() {
      const query = (this.search || "").trim().toLowerCase();
      return this.persons
        .map((person) => {
          const settings = person.settings || {};
          const name = person.user?.name || person.user?.email || "—";
          const status = !person.enable ? "paused" : person.away ? "away" : person.on_shift === true ? "on_shift" : person.on_shift === false ? "off_shift" : "";
          const max = Number(settings.max_jobs) || 0;
          const inHand = Number(person.in_hand) || 0;
          const current = person.id === this.transportationOrder.person_id;
          return {
            person,
            name,
            current,
            status,
            statusText: status ? this.$t(`courier_page.picker.${status}`) : person.user?.email || "",
            dot: status === "on_shift" ? "b-courier-picker__dot--ok" : status === "away" ? "b-courier-picker__dot--warn" : "",
            vehicle: VEHICLES.includes(settings.vehicle) ? this.$t(`courier_page.vehicles.${settings.vehicle}`) : "",
            load: max
              ? this.$t("courier_page.picker.load_limit", { count: this.$n(inHand), max: this.$n(max) })
              : this.$t("courier_page.picker.load", { count: this.$n(inHand) }),
            // At the limit one more job goes over it; the courier's settings may turn the warning off.
            over: !!max && inHand >= max && settings.warn_over !== false,
            inHand,
            // The server refuses paused couriers and the courier who already has the job.
            disabled: !person.enable || current,
            rank: !person.enable ? 3 : person.away ? 2 : person.on_shift === false ? 1 : 0,
          };
        })
        .filter((row) => !query || row.name.toLowerCase().includes(query) || (row.person.user?.email || "").toLowerCase().includes(query))
        .sort((a, b) => Number(b.current) - Number(a.current) || a.rank - b.rank || a.inHand - b.inHand || a.name.localeCompare(b.name));
    },
    canConfirm(): boolean {
      return !!this.selected && !this.busy_save && this.rows.some((row) => row.person.id === this.selected && !row.disabled);
    },
  },
  watch: {
    modelValue: {
      immediate: true,
      handler(open: boolean) {
        if (open) this.load();
      },
    },
  },
  methods: {
    async load() {
      const load_id = ++this.load_id;
      this.busy = true;
      this.selected = null;
      this.search = "";
      try {
        const { data } = await axios.get(window.API.GET_TRANSPORTATION_PERSONS(this.shop.id, this.transportationId), {
          params: { offset: 0, limit: 200, sortBy: "created_at", sortDesc: false },
        });
        if (load_id !== this.load_id) return;
        if (data.error) {
          NotificationService.showErrorAlert(null, data.error_msg);
          return;
        }
        this.persons = data.persons || [];
      } catch (error) {
        if (load_id === this.load_id) NotificationService.showLaravelError(error);
      } finally {
        if (load_id === this.load_id) this.busy = false;
      }
    },
    async assign() {
      if (!this.canConfirm) return;
      this.busy_save = true;
      try {
        const { data } = await axios.post(
          window.API.POST_TRANSPORTATION_ORDER_COURIER(this.shop.id, this.transportationId, this.transportationOrder.id),
          { person_id: this.selected },
        );
        if (data.error) {
          NotificationService.showErrorAlert(null, data.error_msg);
          return;
        }
        const name = data.person?.user?.name || data.person?.user?.email || "";
        NotificationService.showSuccessAlert(null, this.$t("courier_page.picker.done", { name }));
        this.$emit("assigned", data.person, data.transportation_order);
        this.$emit("update:modelValue", false);
      } catch (error) {
        NotificationService.showLaravelError(error);
      } finally {
        this.busy_save = false;
      }
    },
  },
});
</script>

<style lang="scss" scoped>
.b-courier-picker {
  &__head {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 22px 24px 8px !important;
    white-space: normal;
    .v-icon {
      margin-block-start: 3px;
    }
    h2 {
      margin: 0;
      font-size: 17px;
      font-weight: 600;
      line-height: 24px;
    }
    p {
      margin: 2px 0 0;
      color: var(--sd-modern-muted, rgba(0, 0, 0, 0.6));
      font-size: 13px;
      font-weight: 400;
      line-height: 19px;
    }
  }
  &__body {
    padding: 8px 24px 12px !important;
  }
  &__empty {
    margin: 16px 0;
    color: var(--sd-modern-muted, rgba(0, 0, 0, 0.6));
  }
  &__row {
    display: grid;
    grid-template-columns: 18px 36px minmax(0, 1fr) auto 32px;
    gap: 12px;
    align-items: center;
    min-height: 56px;
    padding: 8px 10px;
    border: 1px solid transparent;
    border-radius: 12px;
    cursor: pointer;
    input {
      width: 18px;
      height: 18px;
      accent-color: rgb(var(--v-theme-primary));
    }
    & + & {
      margin-block-start: 2px;
    }
    &:hover {
      background: rgba(var(--v-theme-on-surface), 0.04);
    }
    &--on {
      border-color: rgb(var(--v-theme-primary));
      background: rgba(var(--v-theme-primary), 0.05) !important;
    }
    &--off {
      cursor: default;
      opacity: 0.62;
    }
  }
  &__who {
    display: grid;
    min-width: 0;
    b,
    small {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    b {
      font-size: 14px;
      font-weight: 600;
      line-height: 20px;
    }
    small {
      display: flex;
      align-items: center;
      gap: 6px;
      color: var(--sd-modern-muted, rgba(0, 0, 0, 0.6));
      font-size: 12px;
      line-height: 17px;
    }
  }
  &__dot {
    flex: none;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: currentColor;
    opacity: 0.6;
    &--ok {
      background: #2e9e5b;
      opacity: 1;
    }
    &--warn {
      background: #e8a317;
      opacity: 1;
    }
  }
  &__load {
    display: grid;
    justify-items: end;
    font-size: 12px;
    line-height: 17px;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  &__over {
    color: #b42318;
  }
  &__chip {
    padding: 0 8px;
    border-radius: 7px;
    background: rgba(var(--v-theme-on-surface), 0.07);
    line-height: 22px;
  }
  &__open {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border-radius: 8px;
    color: inherit;
    &:hover {
      background: rgba(var(--v-theme-on-surface), 0.06);
    }
  }
  &__bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    padding: 12px 24px 18px;
    border-block-start: 1px solid rgba(var(--v-theme-on-surface), 0.1);
  }
}
</style>
