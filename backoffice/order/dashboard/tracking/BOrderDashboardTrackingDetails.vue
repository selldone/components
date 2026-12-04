<template>
  <component
    :is="row ? 'div' : 'details'"
    class="b-order-tracking-details"
    :class="{ 'b-order-tracking-details--row': row }"
    v-bind="row ? {} : { open: expanded }"
    @toggle="expanded = $event.target.open"
  >
    <!-- Row: the saved code and link on one line; the form opens only while editing. -->
    <div v-if="row" class="b-order-tracking-details__line">
      <span class="b-order-tracking-details__title">
        <v-icon size="16" aria-hidden="true">qr_code_scanner</v-icon>
        {{ $t('process_center.modern.tracking_title') }}
      </span>
      <template v-if="!(editing && editable)">
        <span class="b-order-tracking-details__line-values">
          <template v-if="deliveryInfo.tracking_code">
            <bdi class="b-order-tracking-details__code" dir="ltr">{{ deliveryInfo.tracking_code }}</bdi>
            <v-btn icon variant="text" class="sd-modern-icon-button" :aria-label="$t('process_center.modern.tracking_copy_code')" @click="copyToClipboard(deliveryInfo.tracking_code)">
              <v-icon size="16" aria-hidden="true">content_copy</v-icon>
              <v-tooltip activator="parent" location="top" open-on-focus content-class="sd-modern-tooltip text-start">{{ $t('process_center.modern.tracking_copy_code') }}</v-tooltip>
            </v-btn>
          </template>
          <a v-if="trackingHref" :href="trackingHref" target="_blank" rel="noopener noreferrer" class="b-order-tracking-details__link">
            <bdi dir="ltr">{{ deliveryInfo.tracking_url.trim().replace(/^https?:\/\//i, '') }}</bdi>
            <v-icon size="14" aria-hidden="true">north_east</v-icon>
          </a>
          <bdi v-else-if="deliveryInfo.tracking_url" dir="ltr">{{ deliveryInfo.tracking_url }}</bdi>
          <v-btn v-if="deliveryInfo.tracking_url" icon variant="text" class="sd-modern-icon-button" :aria-label="$t('process_center.modern.tracking_copy_link')" @click="copyToClipboard(deliveryInfo.tracking_url)">
            <v-icon size="16" aria-hidden="true">content_copy</v-icon>
            <v-tooltip activator="parent" location="top" open-on-focus content-class="sd-modern-tooltip text-start">{{ $t('process_center.modern.tracking_copy_link') }}</v-tooltip>
          </v-btn>
          <span v-if="!deliveryInfo.tracking_code && !deliveryInfo.tracking_url" class="b-order-tracking-details__empty">{{ $t('process_center.modern.tracking_empty') }}</span>
        </span>
        <span v-if="deliveryInfo.tracking_code || deliveryInfo.tracking_url" class="b-order-tracking-details__note">
          <v-icon size="16" aria-hidden="true">visibility</v-icon>
          {{ $t('process_center.modern.tracking_visible') }}
        </span>
        <v-btn v-if="editable && (deliveryInfo.tracking_code || deliveryInfo.tracking_url)" ref="edit" variant="text" color="primary" class="sd-modern-button sd-modern-button--compact sd-modern-button--inline" @click="startEditing">
          <v-icon start size="16" aria-hidden="true">edit</v-icon>
          {{ $t('process_center.modern.tracking_edit') }}
        </v-btn>
        <v-btn v-else-if="editable" ref="edit" variant="outlined" class="sd-modern-button sd-modern-button--small" @click="startEditing">
          <v-icon start size="16" aria-hidden="true">add</v-icon>
          {{ $t('process_center.modern.tracking_add') }}
        </v-btn>
        <span v-else class="b-order-tracking-details__state">
          <v-icon size="14" aria-hidden="true">lock_outline</v-icon>
          {{ $t('process_center.modern.tracking_readonly') }}
        </span>
      </template>
    </div>
    <summary v-else class="b-order-tracking-details__summary">
      <span class="b-order-tracking-details__title">
        <v-icon size="16" aria-hidden="true">qr_code_scanner</v-icon>
        {{ $t('process_center.modern.tracking_title') }}
      </span>
      <bdi v-if="!expanded" class="b-order-tracking-details__preview">
        {{ deliveryInfo.tracking_code || $t(deliveryInfo.tracking_url ? 'process_center.modern.tracking_link_added' : 'process_center.modern.tracking_empty') }}
      </bdi>
      <span class="b-order-tracking-details__state">
        <v-icon size="14" aria-hidden="true">{{ editable ? 'edit' : 'lock_outline' }}</v-icon>
        {{ $t(editable ? 'process_center.modern.tracking_editable' : 'process_center.modern.tracking_readonly') }}
      </span>
      <v-icon class="b-order-tracking-details__chevron" size="17" aria-hidden="true">expand_more</v-icon>
    </summary>

    <form v-if="editing && editable" class="b-order-tracking-details__form" novalidate @submit.prevent="saveTracking">
      <div class="b-order-tracking-details__fields">
        <label>
          {{ $t('order_delivery.tracking.code') }}
          <input ref="code" v-model="trackingCode" dir="ltr" type="text" autocomplete="off" :disabled="busy" />
        </label>
        <label>
          {{ $t('order_delivery.tracking.url') }}
          <input ref="link" v-model="trackingUrl" dir="ltr" type="url" autocomplete="off" placeholder="https://" :disabled="busy" :aria-invalid="linkError || undefined" @input="linkError = false" />
          <span v-if="linkError" class="b-order-tracking-details__error" role="alert">
            {{ $t('process_center.modern.tracking_invalid_link') }}
          </span>
        </label>
      </div>
      <div class="b-order-tracking-details__footer">
        <span class="b-order-tracking-details__note">
          <v-icon size="16" aria-hidden="true">visibility</v-icon>
          {{ $t('process_center.modern.tracking_visible') }}
        </span>
        <div class="b-order-tracking-details__actions">
          <v-btn type="button" variant="text" class="sd-modern-button sd-modern-button--compact sd-modern-button--inline" :disabled="busy" @click="finishEditing">
            {{ $t('global.actions.cancel') }}
          </v-btn>
          <v-btn type="submit" color="primary" variant="flat" class="sd-modern-button sd-modern-button--compact sd-modern-button--primary" :loading="busy" :disabled="busy">
            {{ $t('process_center.modern.tracking_save') }}
          </v-btn>
        </div>
      </div>
    </form>

    <template v-else-if="!row">
    <dl class="b-order-tracking-details__values">
      <div class="b-order-tracking-details__row">
        <dt>{{ $t('order_delivery.tracking.code') }}</dt>
        <dd>
          <bdi v-if="deliveryInfo.tracking_code" class="b-order-tracking-details__code" dir="ltr">{{ deliveryInfo.tracking_code }}</bdi>
          <span v-else class="b-order-tracking-details__empty">{{ $t('process_center.modern.tracking_code_empty') }}</span>
          <v-btn v-if="deliveryInfo.tracking_code" variant="text" color="primary" class="sd-modern-button sd-modern-button--compact sd-modern-button--inline" @click="copyToClipboard(deliveryInfo.tracking_code)">
            <v-icon start size="15" aria-hidden="true">content_copy</v-icon>
            {{ $t('process_center.modern.tracking_copy_code') }}
          </v-btn>
        </dd>
      </div>
      <div class="b-order-tracking-details__row">
        <dt>{{ $t('order_delivery.tracking.url') }}</dt>
        <dd>
          <a v-if="trackingHref" :href="trackingHref" target="_blank" rel="noopener noreferrer" class="b-order-tracking-details__link">
            <bdi dir="ltr">{{ deliveryInfo.tracking_url }}</bdi>
            <v-icon size="14" aria-hidden="true">north_east</v-icon>
          </a>
          <bdi v-else-if="deliveryInfo.tracking_url" dir="ltr">{{ deliveryInfo.tracking_url }}</bdi>
          <span v-else class="b-order-tracking-details__empty">{{ $t('process_center.modern.tracking_link_empty') }}</span>
          <v-btn v-if="deliveryInfo.tracking_url" variant="text" color="primary" class="sd-modern-button sd-modern-button--compact sd-modern-button--inline" @click="copyToClipboard(deliveryInfo.tracking_url)">
            <v-icon start size="15" aria-hidden="true">content_copy</v-icon>
            {{ $t('process_center.modern.tracking_copy_link') }}
          </v-btn>
        </dd>
      </div>
    </dl>

    <div class="b-order-tracking-details__footer">
      <span class="b-order-tracking-details__note">
        <v-icon size="16" aria-hidden="true">visibility</v-icon>
        {{ $t('process_center.modern.tracking_visible') }}
      </span>
      <v-btn v-if="editable" ref="edit" variant="outlined" class="sd-modern-button sd-modern-button--compact" @click="startEditing">
        <v-icon start size="16" aria-hidden="true">edit</v-icon>
        {{ $t('process_center.modern.tracking_edit') }}
      </v-btn>
    </div>
    </template>
    <p v-if="vendorGuidance" class="b-order-tracking-details__guidance">
      {{ $t('vendor_fulfillment.delivery.tracking_warning') }}
    </p>
  </component>
</template>

<script lang="ts">
export default {
  name: "BOrderDashboardTrackingDetails",
  emits: ["set-tracking"],
  props: {
    deliveryInfo: { type: Object, required: true },
    editable: Boolean,
    row: Boolean,
    vendorGuidance: Boolean,
  },
  data() {
    return {
      expanded: !!(this.deliveryInfo.tracking_code || this.deliveryInfo.tracking_url),
      editing: false,
      busy: false,
      linkError: false,
      trackingCode: "",
      trackingUrl: "",
    };
  },
  computed: {
    trackingHref() {
      return this.webTrackingLink(this.deliveryInfo.tracking_url);
    },
  },
  watch: {
    editable(editable) {
      if (!editable) this.editing = false;
    },
  },
  methods: {
    webTrackingLink(value) {
      if (typeof value !== "string") return null;
      const link = value.trim();
      // Some Connect records contain several comma-separated provider links.
      if (!/^https?:\/\/[^\s]+$/i.test(link) || /,\s*https?:\/\//i.test(link)) return null;
      try {
        return new URL(link).href;
      } catch {
        return null;
      }
    },
    startEditing() {
      if (!this.editable || this.busy) return;
      this.trackingCode = this.deliveryInfo.tracking_code ?? "";
      this.trackingUrl = this.deliveryInfo.tracking_url ?? "";
      this.linkError = false;
      this.editing = true;
      this.$nextTick(() => this.$refs.code?.focus());
    },
    finishEditing() {
      if (this.busy) return;
      this.editing = false;
      this.linkError = false;
      this.$nextTick(() => this.$refs.edit?.$el?.focus());
    },
    saveTracking() {
      if (!this.editable || !this.editing || this.busy) return;
      const trackingCode = String(this.trackingCode ?? "").trim() || null;
      const trackingUrl = String(this.trackingUrl ?? "").trim() || null;
      if (trackingUrl && trackingUrl !== this.deliveryInfo.tracking_url && !this.webTrackingLink(trackingUrl)) {
        this.linkError = true;
        this.$refs.link?.focus();
        return;
      }
      this.busy = true;
      this.$emit("set-tracking", {
        tracking_code: trackingCode,
        tracking_url: trackingUrl,
        callback: (success: boolean) => {
          this.busy = false;
          if (success) this.finishEditing();
        },
      });
    },
  },
};
</script>

<style lang="scss" scoped>
.b-order-tracking-details {
  container: order-tracking / inline-size;
  border-block-start: 1px solid var(--sd-modern-border);
  font-size: 13px;
  line-height: 19px;

  &__summary {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px 12px;
    min-block-size: 44px;
    padding-block: 6px;
    list-style: none;
    font-weight: 500;
    cursor: pointer;
  }
  &__summary::-webkit-details-marker { display: none; }
  &__summary:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: -2px; border-radius: 6px; }
  &__title, &__state, &__note { display: inline-flex; align-items: center; gap: 7px; }
  &__title { margin-inline-end: auto; }
  &__state, &__note, &__preview { color: var(--sd-modern-muted); }
  &__state, &__note { font-size: 12px; line-height: 18px; font-weight: 400; }
  &__preview { min-inline-size: 0; overflow-wrap: anywhere; }
  &[open] &__chevron { rotate: 180deg; }
  &__values, &__form { margin: 0; border-block-start: 1px solid var(--sd-modern-border); }
  &__row {
    box-sizing: border-box;
    display: grid;
    grid-template-columns: minmax(100px, 0.3fr) minmax(0, 1fr);
    align-items: center;
    gap: 6px 12px;
    min-block-size: 56px;
    padding-block: 6px;
    border-block-end: 1px solid var(--sd-modern-border);
  }
  &__row dt, &__fields label { color: var(--sd-modern-muted); font-size: 12px; line-height: 18px; }
  &__row dd { display: grid; grid-template-columns: minmax(0, 1fr) max-content; align-items: center; gap: 8px; min-inline-size: 0; margin: 0; }
  &__row dd > :first-child { min-inline-size: 0; overflow-wrap: anywhere; }
  &__code { font-size: 14px; font-weight: 500; }
  &__empty { color: var(--sd-modern-muted); }
  &__link { color: rgb(var(--v-theme-primary)); text-underline-offset: 3px; }
  &__link > .v-icon { margin-inline-start: 4px; }
  &__fields { display: grid; grid-template-columns: minmax(0, 0.7fr) minmax(0, 1fr); gap: 12px; padding-block: 12px; }
  &__fields label { display: grid; align-content: start; gap: 4px; min-inline-size: 0; }
  &__fields input {
    box-sizing: border-box;
    inline-size: 100%;
    min-inline-size: 0;
    min-block-size: 40px;
    padding: 5px 8px;
    border: 1px solid var(--sd-modern-border);
    border-radius: 8px;
    color: rgb(var(--v-theme-on-surface));
    background: rgb(var(--v-theme-surface));
    font: inherit;
    font-size: 14px;
    line-height: 20px;
  }
  &__fields input:focus-visible, &__link:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 1px; }
  &__fields input[aria-invalid="true"] { border-color: rgb(var(--v-theme-error)); }
  &__error { color: rgb(var(--v-theme-error)); }
  &__footer { display: flex; align-items: center; flex-wrap: wrap; justify-content: space-between; gap: 8px 14px; padding-block: 12px; }
  &__form &__footer { border-block-start: 1px solid var(--sd-modern-border); }
  &__actions { display: flex; flex-wrap: wrap; gap: 6px; margin-inline-start: auto; }
  &__guidance { margin: 0 0 12px; color: var(--sd-modern-muted); font-size: 12px; line-height: 18px; }

  &--row { border-block-start: 0; }
  &__line { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 14px; min-block-size: 44px; }
  &__line > &__title { flex: 0 0 132px; margin-inline-end: 0; font-weight: 500; }
  &__line-values { display: flex; align-items: center; flex-wrap: wrap; flex: 1 1 260px; gap: 4px 10px; min-inline-size: 0; overflow-wrap: anywhere; }
  &__line-values .sd-modern-icon-button { --sd-modern-icon-button-size: 32px; border-color: transparent; color: var(--sd-modern-muted); background: transparent; }
  &__line &__code { font-variant-numeric: tabular-nums; }
  &--row &__form { border-block-start: 0; }

  @container order-tracking (max-width: 500px) {
    &__row { grid-template-columns: minmax(0, 1fr); gap: 2px; min-block-size: 60px; padding-block: 7px; }
    &__fields { grid-template-columns: minmax(0, 1fr); }
  }
  @media (pointer: coarse) {
    &__fields input { min-block-size: 44px; font-size: 16px; }
  }
}
</style>
