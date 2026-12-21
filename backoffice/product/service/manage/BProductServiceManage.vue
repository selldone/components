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
  <div :class="{ 'b-service-config text-start': modernView, 'b-service-config--workspace': workspace }">
    <template v-if="modernView && outputs">
      <p v-if="product.parent_id && !workspace" class="sd-modern-notice b-service-config__inherited"><v-icon class="sd-modern-notice__icon" size="17">lock</v-icon><span class="sd-modern-notice__content">{{ tr('inherited') }}</span></p>
      <fieldset class="b-service-config__fields" :disabled="readOnly" :inert="(!workspace && readOnly) || undefined">
        <section class="b-service-config__model" :class="{ 'sd-modern-widget': !workspace }" :aria-labelledby="workspace ? `${modelInputId}-title` : undefined">
          <h2 v-if="workspace" :id="`${modelInputId}-title`" class="sd-modern-title-text">
            {{ tr('model') }}
          </h2>
          <div v-if="type || !workspace" class="b-service-config__model-heading">
            <v-icon :class="{ 'sd-modern-icon': workspace }" :size="workspace ? 22 : 24" aria-hidden="true">{{ modelIcons[outputs.type] || 'tune' }}</v-icon>
            <div>
              <small v-if="!workspace">{{ tr('model') }}</small>
              <h3>{{ type ? modelTitle(type) : tr('choose_model') }}</h3>
              <p :class="{ 'sd-modern-subtitle': workspace }">{{ type ? modelText(type, 'description') : tr('model_help') }}</p>
            </div>
            <v-btn
              ref="changeModel"
              class="sd-modern-button sd-modern-button--inline"
              color="primary"
              variant="text"
              type="button"
              :disabled="readOnly"
              :aria-expanded="modelPickerOpen || !type"
              :aria-controls="modelPickerOpen || !type ? `${modelInputId}-choices` : undefined"
              @click="toggleModelPicker"
            >
              {{ tr(modelPickerOpen ? 'close_models' : 'change_model') }}
              <v-icon end size="16" aria-hidden="true">{{ modelPickerOpen ? 'expand_less' : 'expand_more' }}</v-icon>
            </v-btn>
          </div>
          <p v-else class="sd-modern-subtitle">{{ tr('choose_model') }}</p>
          <div
            v-if="modelPickerOpen || !type"
            :id="`${modelInputId}-choices`"
            ref="modelChoices"
            class="b-service-config__models"
            role="radiogroup"
            :aria-label="tr('model')"
            @keydown.esc="closeModelPicker"
          >
            <label v-for="item in types" :key="item.code" class="b-service-config__choice" :class="{ 'b-service-config__choice--selected': outputs.type === item.code }">
              <input
                type="radio"
                :name="modelInputId"
                :value="item.code"
                :checked="outputs.type === item.code"
                :disabled="readOnly"
                :aria-labelledby="workspace ? `${modelInputId}-${item.code}-label` : undefined"
                :aria-describedby="workspace ? `${modelInputId}-${item.code}-description` : undefined"
                @change="selectType(item.code)"
              />
              <v-icon :class="{ 'sd-modern-icon': workspace }" :size="workspace ? 22 : 19" aria-hidden="true">{{ modelIcons[item.code] || 'tune' }}</v-icon>
              <span>
                <strong :id="`${modelInputId}-${item.code}-label`">{{ modelTitle(item) }}</strong>
                <small :id="`${modelInputId}-${item.code}-description`" :class="{ 'sd-modern-subtitle': workspace }">{{ modelText(item, 'description') }}</small>
              </span>
            </label>
          </div>
        </section>

        <div v-if="type" class="b-service-config__workspace" :class="{ 'sd-modern-widget': workspace }">
          <div class="b-service-config__settings">
            <section v-if="has_reserve || has_booking" class="b-service-config__widget" :class="{ 'sd-modern-widget': !workspace }">
              <header class="b-service-config__heading" :class="{ 'sd-modern-header': workspace }"><v-icon v-if="!workspace" size="19" aria-hidden="true">{{ has_reserve ? 'schedule' : 'date_range' }}</v-icon><div><h3>{{ tr(workspace ? 'request_rules' : has_reserve ? 'weekly_title' : 'dates_title') }}</h3><p v-if="!workspace">{{ tr(has_reserve ? 'weekly_help' : 'dates_help') }}</p></div></header>
              <v-autocomplete ref="timezoneSelect" v-model="outputs.timezone" :items="timezones" :disabled="readOnly" :label="tr('timezone')" :hint="tr(has_booking ? 'dates_timezone_help' : 'timezone_help')" persistent-hint clearable variant="underlined" class="sd-modern-underlined-field b-service-config__timezone" />
              <template v-if="has_reserve && !workspace">
                <u-time-week-picker v-model="outputs.days" modern editable :class="{ 'disabled-no-filter': readOnly }" />
                <p class="sd-modern-notice b-service-config__notice"><v-icon class="sd-modern-notice__icon" size="16">info_outline</v-icon><span class="sd-modern-notice__content">{{ tr(outputs.timezone ? 'request_help' : 'legacy_weekly_help') }}</span></p>
              </template>
              <template v-if="has_booking">
                <div v-if="!rentalHourly" class="b-service-config__times">
                  <label><span>{{ tr(outputs.type === 'RENTAL' ? 'pickup' : 'checkin') }}</span><input type="time" :value="timeValue(outputs.checkin)" :disabled="readOnly" required @input="setTime('checkin', $event.target.value)" /></label>
                  <label><span>{{ tr(outputs.type === 'RENTAL' ? 'return' : 'checkout') }}</span><input type="time" :value="timeValue(outputs.checkout)" :disabled="readOnly" required @input="setTime('checkout', $event.target.value)" /></label>
                </div>
                <template v-if="!workspace">
                  <u-service-date-availability :model-value="outputs.disabled || []" :disabled="readOnly" @update:model-value="outputs.disabled = $event" />
                  <p class="b-service-config__help">{{ tr('inventory_separate') }}</p>
                </template>
              </template>
            </section>

            <section v-if="isRental" class="b-service-config__widget" :class="{ 'sd-modern-widget': !workspace }">
              <header class="b-service-config__heading" :class="{ 'sd-modern-header': workspace }"><v-icon v-if="!workspace" size="19" aria-hidden="true">key</v-icon><div><h3>{{ tr('rental.title') }}</h3><p :class="{ 'sd-modern-subtitle': workspace }">{{ tr('rental.help') }}</p></div></header>
              <b-product-service-rental-terms :model-value="outputs.rental" :currency="product.currency" :disabled="readOnly" @update:model-value="setRental" />
            </section>

            <section v-if="workspace && (has_reserve || has_booking)" class="b-service-config__widget">
              <header class="sd-modern-header b-service-config__heading">
                <div>
                  <h3 :id="`${modelInputId}-approval`">{{ tr('capacity.approval') }}</h3>
                  <p class="sd-modern-subtitle">{{ tr(outputs.capacity ? 'capacity.approval_help' : 'capacity.approval_off') }}</p>
                </div>
                <v-btn class="sd-modern-button sd-modern-button--inline" variant="text" color="primary" @click="$emit('navigate', 'capacity')">
                  {{ tr('capacity.open_capacity') }}
                </v-btn>
              </header>
              <div v-if="outputs.capacity" class="b-service-config__approval" role="radiogroup" :aria-labelledby="`${modelInputId}-approval`">
                <label v-for="choice in ['manual', 'automatic']" :key="choice" class="b-service-config__choice">
                  <input
                    type="radio"
                    :name="`${modelInputId}-approval-choice`"
                    :value="choice"
                    :checked="(outputs.capacity.approval || 'manual') === choice"
                    :disabled="readOnly"
                    @change="setApproval(choice)"
                  >
                  <span><strong>{{ tr(`capacity.${choice}`) }}</strong><small>{{ tr(`capacity.${choice}_help`) }}</small></span>
                </label>
              </div>
            </section>

            <section v-if="has_tasks" class="b-service-config__widget" :class="{ 'sd-modern-widget': !workspace }">
              <header class="b-service-config__heading" :class="{ 'sd-modern-header': workspace }"><v-icon v-if="!workspace" size="19" aria-hidden="true">checklist</v-icon><div><h3>{{ tr(workspace ? 'delivery_checklist' : 'tasks_title') }}</h3><p :class="{ 'sd-modern-subtitle': workspace }">{{ tr('tasks_help') }}</p></div></header>
              <template v-if="malformedTasks">
                <p class="sd-modern-notice" role="status"><span class="sd-modern-notice__content">{{ tr('malformed_tasks') }}</span></p>
                <v-btn class="sd-modern-button sd-modern-button--inline" variant="text" color="primary" :disabled="readOnly" @click="removeMalformedTasks">{{ tr('remove_invalid_tasks') }}</v-btn>
              </template>
              <u-tasks-editor v-else :model-value="outputs.tasks ?? []" modern :editable="!readOnly" :view-only-progress="readOnly" @update:model-value="!readOnly && (outputs.tasks = $event)" />
            </section>

            <section v-if="has_subscription" class="b-service-config__widget" :class="{ 'sd-modern-widget': !workspace }">
              <header class="b-service-config__heading" :class="{ 'sd-modern-header': workspace }"><v-icon v-if="!workspace" size="19" aria-hidden="true">timelapse</v-icon><div><h3>{{ tr('duration_title') }}</h3><p :class="{ 'sd-modern-subtitle': workspace }">{{ tr('duration_help') }}</p></div></header>
              <u-number-input v-model="duration" :class="{ 'sd-modern-underlined-field b-service-config__number': workspace }" :min="1" :max="36500" :decimal="0" :disabled="readOnly" :label="tr('duration_days')" :suffix="tr('days')" />
              <div class="b-service-config__presets"><v-btn v-for="period in subscription_periods" :key="period.duration" class="sd-modern-button sd-modern-button--inline" variant="text" :aria-pressed="duration === period.duration" :disabled="readOnly" @click="duration = period.duration">{{ $n(period.duration) }} {{ tr('days') }}</v-btn></div>
              <p class="sd-modern-notice b-service-config__notice"><v-icon class="sd-modern-notice__icon" size="16">event_repeat</v-icon><span class="sd-modern-notice__content">{{ tr('subscription_help') }}</span></p>
              <details class="b-service-config__comparison"><summary>{{ tr('recurring_title') }}</summary><p>{{ tr('recurring_help') }}</p></details>
            </section>

            <section v-if="has_charge" class="b-service-config__widget" :class="{ 'sd-modern-widget': !workspace }">
              <header class="b-service-config__heading" :class="{ 'sd-modern-header': workspace }"><v-icon v-if="!workspace" size="19" aria-hidden="true">battery_charging_full</v-icon><div><h3>{{ tr('credit_title') }}</h3><p :class="{ 'sd-modern-subtitle': workspace }">{{ tr('credit_help') }}</p></div></header>
              <u-number-input v-model="outputs.charge" :class="{ 'sd-modern-underlined-field b-service-config__number': workspace }" :min="0" :max="2147483647" :decimal="0" :disabled="readOnly" :label="tr('initial_credit')" :suffix="tr('units')" />
              <p class="sd-modern-notice b-service-config__notice"><v-icon class="sd-modern-notice__icon" size="16">info_outline</v-icon><span class="sd-modern-notice__content">{{ tr('credit_integration') }}</span></p>
            </section>
          </div>

          <aside v-if="!workspace" class="b-service-config__preview">
            <div class="b-service-config__preview-label"><v-icon size="16" aria-hidden="true">visibility</v-icon>{{ tr('preview') }}</div>
            <p class="mb-3">{{ tr('preview_help') }}</p>
            <s-service-cart-row :key="`${product.id}:${outputs.type}:${previewRevision}`" :product="product" />
          </aside>
        </div>
      </fieldset>

      <details class="b-service-config__guide" :class="{ 'sd-modern-widget sd-modern-disclosure': workspace }">
        <summary :class="{ 'sd-modern-disclosure__summary': workspace }"><v-icon size="18" aria-hidden="true">alt_route</v-icon><span :class="{ 'sd-modern-disclosure__copy': workspace }">{{ tr('guide_title') }}</span><v-icon :class="{ 'sd-modern-disclosure__chevron': workspace }" size="16" aria-hidden="true">expand_more</v-icon></summary>
        <div class="b-service-config__guide-body" :class="{ 'sd-modern-disclosure__content': workspace }">
          <section><v-icon size="19" aria-hidden="true">tune</v-icon><div><h3>{{ tr('guide_builtin_title') }}</h3><p>{{ tr('guide_builtin') }}</p><v-btn class="sd-modern-button sd-modern-button--inline" color="primary" variant="text" :disabled="!!disabled" @click="$emit('navigate', 'availability')">{{ tr('open_availability') }}<v-icon end size="16">arrow_forward</v-icon></v-btn></div></section>
          <section><v-icon size="19" aria-hidden="true">web</v-icon><div><h3>{{ tr('guide_layout_title') }}</h3><p>{{ tr('guide_layout') }}</p></div></section>
          <section><v-icon size="19" aria-hidden="true">dns</v-icon><div><h3>{{ tr('guide_server_title') }}</h3><p>{{ tr('guide_server') }}</p></div></section>
          <section><v-icon size="19" aria-hidden="true">data_object</v-icon><div><h3>{{ tr('guide_metadata_title') }}</h3><p>{{ tr('guide_metadata') }}</p><dl><div><dt><v-icon size="15" aria-hidden="true">public</v-icon>{{ tr('public_metadata') }}</dt><dd>{{ tr('public_metadata_help') }}</dd></div><div><dt><v-icon size="15" aria-hidden="true">lock_outline</v-icon>{{ tr('private_metadata') }}</dt><dd>{{ tr('private_metadata_help') }}</dd></div><div><dt><v-icon size="15" aria-hidden="true">smart_toy</v-icon>{{ tr('agent_metadata') }}</dt><dd>{{ tr('agent_metadata_help') }}</dd></div></dl><v-btn v-if="metadataAvailable" class="sd-modern-button sd-modern-button--inline" color="primary" variant="text" :disabled="!!disabled" @click="$emit('navigate', 'metadata')">{{ tr('open_metadata') }}<v-icon end size="16">arrow_forward</v-icon></v-btn></div></section>
        </div>
      </details>
      <p v-if="validationMessage" role="alert" class="sd-modern-notice b-service-config__validation"><v-icon class="sd-modern-notice__icon" size="17">error_outline</v-icon><span class="sd-modern-notice__content">{{ validationMessage }}</span></p>
    </template>
    <template v-else>
    <div class="widget-box mb-5">
      <u-widget-header
        :title="$t('service_design.type')"
        icon="home_repair_service"
      ></u-widget-header>
      <v-list-subheader>
        {{ $t("service_design.type_message") }}
      </v-list-subheader>
      <u-smart-select
        v-model="outputs.type"
        :items="Object.values(types)"
        item-description="desc"
        item-text="title"
        item-value="code"
      >
        <template v-slot:append-title="{ item }">
          <v-chip
            v-for="it in item.form"
            :key="it"
            class="ma-1 px-1"
            label
            size="x-small"
            >{{ it }}
          </v-chip>
        </template>
      </u-smart-select>
    </div>

    <!-- ----------------------- Tasks ----------------------- -->

    <div v-if="has_tasks" class="widget-box mb-5">
      <u-widget-header
        :title="$t('global.service.task.title')"
        icon="playlist_add_check"
      ></u-widget-header>
      <v-list-subheader>
        You can set default tasks for this service, which will automatically be
        added to each order. You can then add or modify tasks for each specific
        order upon receipt.
      </v-list-subheader>

      <template v-if="malformedTasks">
        <p>{{ tr('malformed_tasks') }}</p>
        <v-btn :disabled="readOnly" @click="removeMalformedTasks">{{ tr('remove_invalid_tasks') }}</v-btn>
      </template>
      <u-tasks-editor v-else :model-value="outputs.tasks ?? []" editable @update:model-value="outputs.tasks = $event" />
    </div>

    <!-- ----------------------- Appointment ----------------------- -->
    <div v-if="has_reserve" class="widget-box mb-5">
      <u-widget-header
        :title="$t('global.service.appointment.title')"
        icon="date_range"
      ></u-widget-header>
      <v-list-subheader>
        You can schedule appointments by specifying the day of the week and
        time. This is beneficial for consultation, medical services, or any
        other service that requires bookings at specific times on specific
        weekdays.
      </v-list-subheader>

      <u-time-week-picker
        v-model="outputs.days"
        class="my-2 max-width-field-large mx-auto"
        editable
      ></u-time-week-picker>
      <v-list-subheader>
        ● Choose the time blocks you want to make available for customer
        selection.
      </v-list-subheader>
    </div>

    <!-- ----------------------- Booking ----------------------- -->
    <div v-if="has_booking" class="widget-box mb-5">
      <u-widget-header
        :title="$t('global.service.booking.title')"
        icon="book_online"
      ></u-widget-header>
      <v-list-subheader>
        You can set available dates and times for check-in and checkout for
        services that require booking.
      </v-list-subheader>

      <v-row align="center" class="text-center my-2" no-gutters>
        <div class="flex-grow-1 p-2">
          <div class="text-muted text-uppercase text-subtitle-2 mb-2">
            Check-in
          </div>
          <u-time-picker
            v-model="outputs.checkin"
            drop-direction="auto"
            format="HH:mm"
            input-width="160px"
            min-height="42px"
          >
          </u-time-picker>
        </div>
        <div class="flex-grow-1 p-2">
          <div class="text-muted text-uppercase mb-2 text-subtitle-2">
            Check-out
          </div>
          <u-time-picker
            v-model="outputs.checkout"
            drop-direction="auto"
            format="HH:mm"
            input-width="160px"
            min-height="42px"
          ></u-time-picker>
        </div>
      </v-row>
      <v-date-picker
        :model-value="outputs.disabled?.map((d) => new Date(d))"
        @update:model-value="
          (v) =>
            (outputs.disabled = v
              .filter((x) => x?.isAfterToday() || x?.isToday())
              .map((date) => date))
        "
        title="Unavailable Dates"
        view-mode="month"
        width="100%"
        multiple

        :min="new Date().setStart()"

        bg-color="transparent"
      >
      </v-date-picker>
    </div>

    <!-- ----------------------- Subscription duration ----------------------- -->
    <div v-if="has_subscription" class="widget-box mb-5">
      <u-widget-header
        :title="$t('global.service.subscription.title')"
        icon="timelapse"
      ></u-widget-header>
      <v-list-subheader>
        <div>
          For subscription services, you can specify a duration. This helps
          store information in Selldone, especially if you're using API
          connections for your service. However, if you wish to sell a
          subscription with <b>recurring payments</b>, you should opt for
          creating a <b>Subscription Product</b> instead.
        </div>
      </v-list-subheader>

      <u-number-input
        v-model="outputs.days"
        :decimal="0"
        :min="0"
        label="Subscription period"
        placeholder="Ex. 90 days"
        suffix="days"
      >
      </u-number-input>

      <div class="text-center">
        <v-btn-toggle v-model="outputs.days" rounded selected-class="blue-flat">
          <v-btn
            v-for="(sub, key) in subscription_periods"
            :key="key"
            :value="sub.duration"
            size="large"
          >
            <div class="small mt-1">
              <v-icon size="small">{{ sub.icon }}</v-icon>
              <p class="mb-0 mt-1">
                <b>{{ sub.duration }}</b> days
              </p>
            </div>
          </v-btn>
        </v-btn-toggle>
      </div>
    </div>

    <!-- ----------------------- Charge ----------------------- -->
    <div v-if="has_charge" class="widget-box mb-5">
      <u-widget-header
        :title="$t('global.service.charge.title')"
        icon="data_saver_on"
      ></u-widget-header>
      <v-list-subheader>
        You can assign an initial charge for your service. This is handy when
        integrating your service with an API and using Selldone just for
        handling payments and orders. Moreover, this charge can be consumed via
        API. It is stored in our database for reference.
      </v-list-subheader>

      <u-number-input
        v-model="outputs.charge"
        :decimal="0"
        :min="0"
        label="Initial charge"
        placeholder="Ex. 2000 units"
        suffix="units"
      >
      </u-number-input>
    </div>
    </template>
  </div>
</template>

<script lang="ts">
import UTasksEditor from "../../../../ui/task/editor/UTasksEditor.vue";
import UNumberInput from "../../../../ui/number/input/UNumberInput.vue";
import UTimeWeekPicker from "../../../../ui/time/week-picker/UTimeWeekPicker.vue";
import { ServiceTypes } from "@selldone/core-js/enums/product/ServiceTypes";
import UTimePicker from "../../../../ui/time/picker/UTimePicker.vue";
import USmartSelect from "../../../../ui/smart/select/USmartSelect.vue";
import { WeekDays } from "@selldone/core-js/enums/logistic/WeekDays.ts";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import { useId } from "vue";
import UServiceDateAvailability from "../../../../ui/date/service-availability/UServiceDateAvailability.vue";
import SServiceCartRow from "@selldone/components-vue/storefront/product/service/SServiceCartRow.vue";
import BProductServiceRentalTerms from "./BProductServiceRentalTerms.vue";
import { compactRentalTerms, rentalTermsError } from "./rental-terms";

export default {
  name: "BProductServiceManage",
  mixins: [DateMixin],
  components: {
    USmartSelect,
    UTimePicker,
    UTimeWeekPicker,
    UNumberInput,
    UTasksEditor,
    UServiceDateAvailability,
    SServiceCartRow,
    BProductServiceRentalTerms,
  },
  emits: ['navigate'],
  setup() { return { modelInputId: `service-model-${useId()}` }; },
  props: {
    modern: { type: Boolean, default: false },
    workspace: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    metadataAvailable: { type: Boolean, default: false },
    product: {
      required: true,
      type: Object,
    },
  },
  data: () => ({
    modelPickerOpen: false,
    modelDrafts: {},
    savedSnapshot: '',
    validationMessage: '',
    previewRevision: 0,
    modelIcons: { DEMAND: 'home_repair_service', BOOKING: 'date_range', APPOINTMENT: 'event_available', RENTAL: 'key', SUBSCRIPTION: 'timelapse', CHARGE: 'battery_charging_full', CUSTOM: 'checklist' },
    WeekDays: WeekDays,

    types: ServiceTypes,

    //--------------------
    subscription_periods: {
      day: { duration: 1, title: "One day", icon: "fa:fas fa-calendar-day" },
      week: { duration: 7, title: "One week", icon: "fa:fas fa-calendar-week" },
      month: {
        duration: 30,
        title: "One month",
        icon: "fa:fas fa-calendar-check",
      },
      three_month: {
        duration: 90,
        title: "Three months",
        icon: "fa:fas fa-calendar-check",
      },
      six_month: {
        duration: 180,
        title: "Six months",
        icon: "fa:fas fa-calendar-alt",
      },
      year: { duration: 365, title: "One year", icon: "fa:fas fa-calendar" },
    },
    //--------------------
    outputs: null,
  }),

  computed: {
    modernView() { return this.modern || this.workspace; },
    readOnly() { return this.disabled || !!this.product.parent_id; },
    hasUnsavedChanges() { return this.savedSnapshot !== JSON.stringify(this.product.outputs); },
    timezones() {
      const supported = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : ['Asia/Dubai', 'Asia/Tehran', 'Europe/London', 'America/New_York'];
      return [...new Set(['UTC', this.outputs?.timezone, ...supported].filter(Boolean))];
    },
    duration: {
      get() {
        const value = this.numberValue(this.outputs?.subscription ?? this.outputs?.days);
        return Number.isFinite(value) ? value : null;
      },
      set(value) {
        if (this.readOnly) return;
        this.outputs.subscription = value;
        delete this.outputs.days;
      },
    },
    type() {
      const code = this.outputs?.type;
      return typeof code === 'string' && Object.hasOwn(ServiceTypes, code) ? ServiceTypes[code] : null;
    },
    has_tasks() {
      return this.type && this.type.form.includes("tasks");
    },
    malformedTasks() {
      const tasks = this.outputs?.tasks;
      return tasks != null && (!Array.isArray(tasks) || !tasks.every(this.isTaskRow));
    },
    has_reserve() {
      return this.type && this.type.form.includes("reserve");
    },
    has_booking() {
      return this.type && this.type.form.includes("booking");
    },
    isRental() {
      return this.outputs?.type === "RENTAL";
    },
    // Hourly rentals use opening hours instead of fixed pickup and return times.
    rentalHourly() {
      return this.isRental && this.outputs.rental?.unit === "hour";
    },
    has_subscription() {
      return this.type && this.type.form.includes("subscription");
    },
    has_charge() {
      return this.type && this.type.form.includes("charge");
    },
  },
  watch: {
    'product.outputs'(value) { this.outputs = value; },
    product() { this.initialize(); },
    'product.id'() { this.initialize(); },
  },
  created() {
    this.initialize();
  },
  methods: {
    tr(key, values = {}) { return this.$t('service_design.refined.' + key, values); },
    modelTitle(item) { return this.modelText(item, 'title'); },
    modelText(item, field) {
      const key = 'service_design.refined.models.' + item.code + '.' + field;
      const refined = this.$t(key);
      if (refined !== key) return refined;
      const registryKey = field === 'title' ? item.title : item.desc;
      const registryText = registryKey && this.$t(registryKey);
      if (registryText && registryText !== registryKey) return registryText;
      return field === 'title' ? item.code.replaceAll('_', ' ') : '';
    },
    focusRules() {
      if (this.readOnly) return;
      this.$nextTick(() => {
        const control = this.$refs.timezoneSelect || this.$refs.changeModel?.$el;
        if (control) control.focus();
        else this.focusModelChoice();
      });
    },
    focusModelChoice() {
      const choices = this.$refs.modelChoices;
      (choices?.querySelector('input:checked') || choices?.querySelector('input'))?.focus();
    },
    toggleModelPicker() {
      if (this.readOnly) return;
      if (!this.workspace) {
        this.modelPickerOpen = !this.modelPickerOpen;
      } else if (this.modelPickerOpen) {
        this.closeModelPicker();
      } else {
        this.modelPickerOpen = true;
        this.$nextTick(this.focusModelChoice);
      }
    },
    closeModelPicker(event) {
      if (!this.workspace || !this.type || !this.modelPickerOpen) return;
      event?.stopPropagation();
      this.modelPickerOpen = false;
      this.$nextTick(() => this.$refs.changeModel?.$el?.focus());
    },
    initialize() {
      if (!this.product.outputs || typeof this.product.outputs !== 'object' || Array.isArray(this.product.outputs)) this.product.outputs = { type: null };
      this.outputs = this.product.outputs;
      if (this.workspace) this.modelPickerOpen = false;
      this.markSaved();
    },
    selectType(code) {
      if (this.readOnly || typeof code !== 'string' || !Object.hasOwn(ServiceTypes, code) || code === this.outputs.type) return;
      const previous = this.outputs;
      if (this.type) this.modelDrafts[this.type.code] = JSON.parse(JSON.stringify(previous));
      const next = { ...previous, type: code };
      const saved = this.modelDrafts[code];
      if (saved) {
        const draft = JSON.parse(JSON.stringify(saved));
        // Restore only model settings. Integrations may have updated their own fields since this draft.
        for (const field of ['days', 'subscription', 'tasks', 'charge', 'checkin', 'checkout', 'disabled', 'timezone', 'capacity', 'rental']) {
          if (Object.hasOwn(draft, field)) next[field] = draft[field];
          else delete next[field];
        }
      }
      // days is a weekly map for appointments but a number in legacy subscriptions.
      const form = ServiceTypes[code].form;
      if (next.capacity) {
        const capacity = { ...next.capacity };
        if (!form.includes('booking')) delete capacity.rooms;
        if (!form.includes('reserve')) {
          delete capacity.hourly;
          delete capacity.overrides;
        }
        if (Array.isArray(capacity.rooms) || Number.isInteger(capacity.hourly)) next.capacity = capacity;
        else delete next.capacity;
      }
      const legacyDuration = this.numberValue(next.days);
      if (form.includes('reserve')) next.days = next.days && typeof next.days === 'object' && !Array.isArray(next.days) ? next.days : {};
      else delete next.days;
      if (form.includes('subscription')) next.subscription = next.subscription ?? (Number.isFinite(legacyDuration) ? legacyDuration : 30);
      else delete next.subscription;
      if (form.includes('tasks')) next.tasks = Array.isArray(next.tasks) ? next.tasks : [];
      else delete next.tasks;
      if (form.includes('charge')) next.charge = next.charge ?? 0;
      else delete next.charge;
      if (code !== 'RENTAL') delete next.rental;
      if (form.includes('booking')) {
        next.checkin = next.checkin || { HH: 14, mm: 0 };
        next.checkout = next.checkout || { HH: 11, mm: 0 };
      } else {
        delete next.checkin;
        delete next.checkout;
      }
      if (form.includes('reserve') || form.includes('booking')) {
        if (this.has_reserve || this.has_booking) {
          next.disabled = previous.disabled;
          if (Object.hasOwn(previous, 'timezone')) next.timezone = previous.timezone;
          else delete next.timezone;
        }
        next.disabled = Array.isArray(next.disabled) ? next.disabled : [];
        if (!this.type) next.timezone = next.timezone || 'UTC';
      } else delete next.disabled;
      this.product.outputs = next;
      this.outputs = next;
      this.modelPickerOpen = this.workspace;
      this.validationMessage = '';
      this.previewRevision++;
    },
    numberValue(value) {
      if (typeof value === 'number') return value;
      return typeof value === 'string' && /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value.trim()) ? Number(value) : NaN;
    },
    timeValue(value) {
      const hour = this.numberValue(value?.HH);
      const minute = this.numberValue(value?.mm);
      if (!Number.isInteger(hour) || hour < 0 || hour > 23 || !Number.isInteger(minute) || minute < 0 || minute > 59) return '';
      return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    },
    setTime(field, value) {
      if (this.readOnly) return;
      const [HH, mm] = value.split(':').map(Number);
      this.outputs[field] = value ? { HH, mm } : null;
    },
    setRental(value) {
      if (this.readOnly) return;
      this.outputs.rental = value;
    },
    setApproval(value) {
      if (this.readOnly || !this.outputs.capacity || !['manual', 'automatic'].includes(value)) return;
      this.outputs.capacity = { ...this.outputs.capacity, approval: value };
    },
    isTaskRow(task) {
      return task && typeof task === 'object' && !Array.isArray(task) &&
        (task.title == null || typeof task.title === 'string') &&
        (task.progress == null || Number.isFinite(this.numberValue(task.progress)));
    },
    removeMalformedTasks() {
      if (this.readOnly) return;
      this.outputs.tasks = Array.isArray(this.outputs.tasks) ? this.outputs.tasks.filter(this.isTaskRow) : [];
      this.validationMessage = '';
    },
    markSaved() { this.savedSnapshot = JSON.stringify(this.product.outputs); this.modelDrafts = {}; this.validationMessage = ''; },
    discardChanges() {
      if (this.readOnly || !this.savedSnapshot) return;
      this.product.outputs = JSON.parse(this.savedSnapshot);
      this.outputs = this.product.outputs;
      this.modelDrafts = {};
      this.validationMessage = '';
      this.previewRevision++;
    },
    prepareSave() {
      if (this.disabled) return false;
      if (!this.modernView || this.product.parent_id) return true;
      let error = '';
      if (!this.type) error = 'choose_model';
      else if (this.outputs.timezone) {
        try {
          if (typeof this.outputs.timezone !== 'string' || /^[+-]/.test(this.outputs.timezone)) throw new RangeError();
          new Intl.DateTimeFormat('en', { timeZone: this.outputs.timezone }).format();
        }
        catch { error = 'invalid_timezone'; }
      }
      if (!error && this.has_reserve && this.outputs.capacity && Object.hasOwn(this.outputs.capacity, 'hourly') && !this.outputs.timezone)
        error = 'invalid_timezone';
      const credit = this.numberValue(this.outputs.charge);
      const tasks = this.outputs.tasks;
      if (!error && this.has_subscription && (!Number.isInteger(this.duration) || this.duration < 1 || this.duration > 36500)) error = 'invalid_duration';
      if (!error && this.has_charge && (!Number.isInteger(credit) || credit < 0 || credit > 2147483647)) error = 'invalid_credit';
      if (!error && this.has_tasks && (this.malformedTasks || tasks?.length > 100 || tasks?.some(task => !task.title?.trim() || [...task.title].length > 1000 || task.progress < 0 || task.progress > 100))) error = 'invalid_tasks';
      if (!error && this.has_booking && !this.rentalHourly && ['checkin', 'checkout'].some(field => !this.timeValue(this.outputs[field]))) error = 'invalid_time';
      if (!error && this.isRental) error = rentalTermsError(this.outputs.rental);
      this.validationMessage = error ? this.tr(error) : '';
      if (error) return false;
      if (this.has_subscription) this.duration = this.duration;
      if (this.has_charge) this.outputs.charge = credit;
      if (this.isRental && this.outputs.rental) this.outputs.rental = compactRentalTerms(this.outputs.rental);
      if (this.has_booking) {
        for (const field of ['checkin', 'checkout']) {
          const time = this.outputs[field];
          this.outputs[field] = { ...time, HH: this.numberValue(time.HH), mm: this.numberValue(time.mm) };
        }
      }
      return true;
    },
  },
};
</script>

<style lang="scss" scoped>
.b-service-config {
  color: rgb(var(--v-theme-on-surface)); font-size: 13px; line-height: 20px;
  &__fields { display: grid; gap: 18px; min-inline-size: 0; padding: 0; border: 0; margin: 0; }
  &__model, &__widget, &__preview { padding: 22px; min-inline-size: 0; }
  &__model-heading { display: flex; align-items: center; gap: 12px; > div { flex: 1; min-inline-size: 0; } > .v-icon { flex-shrink: 0; } small { display: block; color: var(--sd-modern-muted); font-size: 11px; margin-block-end: 3px; } }
  h3 { margin: 0; font-size: 15px; font-weight: 500; line-height: 23px; }
  p { margin: 3px 0 0; color: var(--sd-modern-muted); font-size: 13px; line-height: 21px; }
  &__models { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; border-block-start: 1px solid var(--sd-modern-border); padding-block-start: 18px; margin-block-start: 18px; }
  &__choice { display: flex; align-items: flex-start; gap: 10px; padding: 13px; border: 1px solid var(--sd-modern-border); border-radius: 9px; cursor: pointer; > input { flex-shrink: 0; margin-block-start: 4px; accent-color: rgb(var(--v-theme-primary)); } > .v-icon { flex-shrink: 0; margin-block-start: 2px; } > span { min-inline-size: 0; } strong { display: block; font-weight: 500; } small { display: block; margin-block-start: 3px; color: var(--sd-modern-muted); font-size: 11px; line-height: 18px; } }
  &__choice--selected { border-color: rgb(var(--v-theme-primary)); background: var(--sd-modern-inset); }
  &__approval { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr)); gap: 8px; }
  &__workspace { display: grid; grid-template-columns: minmax(0, 3fr) minmax(310px, 2fr); gap: 18px; align-items: start; }
  &__settings { display: grid; gap: 18px; min-inline-size: 0; }
  &__heading { display: flex; align-items: flex-start; gap: 11px; margin-block-end: 20px; > .v-icon { margin-block-start: 2px; color: var(--sd-modern-muted); } > div { min-inline-size: 0; } }
  &__timezone { margin-block-end: 20px; }
  &__times { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; margin-block-end: 20px; label { display: grid; gap: 5px; font-size: 12px; } input { inline-size: 100%; min-inline-size: 0; min-block-size: 40px; border: 0; border-block-end: 1px solid var(--sd-modern-border); font: inherit; font-size: 14px; color: inherit; background: rgb(var(--v-theme-surface)); padding-block: 7px; } }
  &__notice { margin-block-start: 18px !important; }
  &__help { margin-block-start: 16px !important; font-size: 12px !important; }
  &__presets { display: flex; flex-wrap: wrap; gap: 6px; margin-block-start: 14px; .v-btn[aria-pressed=true] { background: var(--sd-modern-inset); } }
  &__comparison { margin-block-start: 18px; summary { cursor: pointer; font-size: 13px; } p { margin-block-start: 8px; } }
  &__preview { padding: 0; p { font-size: 12px; } }
  &__preview-label { display: flex; align-items: center; gap: 7px; margin-block-end: 14px; color: var(--sd-modern-muted); font-size: 11px; }
  &__guide { margin-block-start: 20px; border-block-start: 1px solid var(--sd-modern-border); > summary { display: flex; align-items: center; gap: 9px; padding-block: 17px 0; list-style: none; cursor: pointer; > span { flex: 1; } &::-webkit-details-marker { display: none; } } }
  &__guide-body { display: grid; gap: 18px; margin-block-start: 18px; > section { display: flex; align-items: flex-start; gap: 12px; > .v-icon { color: var(--sd-modern-muted); margin-block-start: 3px; } > div { min-inline-size: 0; } } h3 { font-size: 14px; } dl { display: grid; gap: 10px; margin-block: 12px; } dt { display: flex; align-items: center; gap: 7px; font-size: 12px; } dd { margin: 2px 0 0; color: var(--sd-modern-muted); font-size: 12px; } }
  &__validation { margin-block-start: 18px !important; }
  :deep(.v-label) { font-size: 12px; }
  :deep(.v-messages) { font-size: 12px; line-height: 19px; }
  @container product-service (max-width: 780px) { &__workspace { grid-template-columns: minmax(0, 1fr); } }
  @media (max-width: 900px) { &__workspace { grid-template-columns: minmax(0, 1fr); } }
  @media (max-width: 600px) { &__model, &__widget { padding: 18px; } &__models { grid-template-columns: minmax(0, 1fr); } &__model-heading { flex-wrap: wrap; > .v-btn { margin-inline-start: 36px; } } &__times input { font-size: 16px; min-block-size: 44px; } }

  &--workspace {
    .b-service-config__fields { gap: 16px; }
    .b-service-config__model { padding: 0; }
    .b-service-config__model-heading,
    .b-service-config__choice {
      align-items: center;
      gap: 12px;
      padding: 14px;
      border: 1px solid var(--sd-modern-border);
      border-radius: 12px;
      background: rgb(var(--v-theme-surface));
      overflow-wrap: anywhere;

      .sd-modern-icon { flex: 0 0 40px; }
      .sd-modern-subtitle { margin-block-start: 3px; font-size: 13px; font-weight: 400; line-height: 19px; }
    }
    .b-service-config__model-heading {
      margin-block-start: 12px;
      h3 { font-size: 15px; font-weight: 600; line-height: 22px; }
      > .v-btn { margin-inline-start: 0; }
    }
    .b-service-config__models {
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 272px), 1fr));
      gap: 12px;
      margin-block-start: 12px;
      padding: 0;
      border: 0;
    }
    .b-service-config__choice {
      min-block-size: 44px;

      > input { order: 1; flex: 0 0 15px; inline-size: 15px; block-size: 15px; margin: 0; }
      > span:not(.sd-modern-icon) { flex: 1; }
      strong { font-size: 15px; font-weight: 600; }
      &:has(input:enabled):hover { border-color: rgb(var(--v-theme-primary)); }
      &:has(input:focus-visible) { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 3px; }
      &:has(input:disabled) { cursor: default; }
      &--selected {
        border-color: rgb(var(--v-theme-primary));
        background: color-mix(in srgb, rgb(var(--v-theme-primary)) 6%, rgb(var(--v-theme-surface)));
        .sd-modern-icon { color: rgb(var(--v-theme-primary)); }
      }
    }
    .b-service-config__workspace {
      display: block;
      gap: 16px;
      padding: 18px;
      border-radius: 14px;
      font-size: 13px;
      line-height: 20px;
    }

    .b-service-config__timezone,
    .b-service-config__times { max-inline-size: 28rem; }
    .b-service-config__number { max-inline-size: 255px; }
    .b-service-config__settings { gap: 16px; }
    .b-service-config__widget { border-block-start: 1px solid var(--sd-modern-border); padding: 16px 0 0; }
    .b-service-config__widget:first-child { border: 0; padding-block-start: 0; }
    .b-service-config__heading {
      margin-block-end: 15px;
      gap: 12px;
      align-items: center;

      h3 { font-size: 16px; font-weight: 500; line-height: 22px; }
      .sd-modern-subtitle { margin-block-start: 3px; font-size: 12px; line-height: 18px; }
    }
    .b-service-config__timezone { margin-block-end: 0; }
    .b-service-config__times { margin-block: 12px 0; }
    .b-service-config__guide {
      margin-block-start: 16px;
      border-radius: 14px;

      > summary { min-block-size: 44px; padding: 12px 18px; font-weight: 500; }
    }
    .b-service-config__guide-body { margin-block-start: 0; padding: 16px 18px 18px; }

    @media (max-width: 599px) {
      .b-service-config__workspace,
      .b-service-config__guide > summary,
      .b-service-config__guide-body { padding-inline: 12px; }
      .b-service-config__workspace { padding-block: 12px; }
    }
  }
}
</style>
