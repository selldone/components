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

<!-- Delivery checklist: the default tasks copied to every new order, each with its starting progress. -->
<template>
  <section class="sd-modern-widget b-svc-card b-svc-tasks">
    <header class="b-svc-head">
      <div class="b-svc-head__title">
        <v-icon icon="checklist" size="18" aria-hidden="true" />
        <div>
          <h2>{{ tr('delivery_checklist') }}</h2>
          <p>{{ c(custom ? 'tasks_sub_custom' : 'tasks_sub') }}</p>
        </div>
      </div>
      <div class="b-svc-head__action">
        <span class="b-svc-count">{{ c('of_tasks', { count: $n(rows.length), max: $n(maxTasks) }) }}</span>
        <button v-if="editable" type="button" class="b-svc-button b-svc-button--small" :disabled="rows.length >= maxTasks" @click="add">
          <v-icon icon="add" size="17" aria-hidden="true" />{{ c('add_task') }}
        </button>
      </div>
    </header>

    <draggable
      v-if="rows.length"
      :model-value="rows"
      :item-key="keyOf"
      tag="ul"
      handle=".b-svc-tasks__handle"
      :disabled="!editable"
      :animation="200"
      class="b-svc-tasks__list"
      @update:model-value="$emit('update', $event)"
    >
      <template #item="{ element, index }">
        <li class="b-svc-tasks__row">
          <button
            v-if="editable"
            type="button"
            class="b-svc-tasks__handle"
            :aria-label="c('reorder_task', { number: $n(index + 1) })"
            :title="c('reorder_task', { number: $n(index + 1) })"
            @keydown.up.prevent="move(index, -1)"
            @keydown.down.prevent="move(index, 1)"
          ><v-icon icon="drag_indicator" size="18" aria-hidden="true" /></button>
          <span v-else></span>
          <span class="b-svc-tasks__number" aria-hidden="true">{{ $n(index + 1) }}</span>
          <input
            class="b-svc-tasks__title"
            type="text"
            maxlength="1000"
            :value="element.title ?? ''"
            :placeholder="c('task_title')"
            :aria-label="c('task_label', { number: $n(index + 1) })"
            :readonly="!editable"
            @input="patch(index, { title: $event.target.value })"
          >
          <span class="b-svc-tasks__progress">
            <v-slider
              :model-value="progress(element)"
              :min="0"
              :max="100"
              :step="1"
              :track-size="4"
              :thumb-size="14"
              :disabled="!editable"
              :aria-label="c('task_progress', { number: $n(index + 1) })"
              color="primary"
              hide-details
              @update:model-value="patch(index, { progress: Math.round($event) })"
            />
            <span>{{ $n(progress(element)) }}%</span>
          </span>
          <button
            v-if="editable"
            type="button"
            class="sd-modern-icon-button b-svc-tasks__remove"
            :aria-label="c('remove_task', { number: $n(index + 1) })"
            :title="c('remove_task', { number: $n(index + 1) })"
            @click="remove(index)"
          ><v-icon icon="delete_outline" size="17" aria-hidden="true" /></button>
          <span v-else></span>
        </li>
      </template>
    </draggable>
    <p v-else class="b-svc-tasks__empty">{{ c('no_tasks') }}</p>
    <p class="b-svc-tasks__note">{{ c('tasks_note') }}</p>
  </section>
</template>

<script lang="ts">
import { defineAsyncComponent, toRaw } from "vue";

type Task = { title?: string | null; progress?: number | null };
const MAX_TASKS = 100;
/** Tasks have no id, and every edit makes a new object; a row keeps its key so its input is not rebuilt (and keeps focus) while typing. */
const rowKeys = new WeakMap<object, number>();
let lastRowKey = 0;

export default {
  name: "BProductServiceChecklist",
  components: { draggable: defineAsyncComponent(() => import("../../../../ui/sortable/USortableList.ts")) },
  emits: ["update"],
  props: {
    tasks: { type: Array, default: () => [] },
    editable: Boolean,
    /** A custom workflow describes the checklist as the merchant's own steps. */
    custom: Boolean,
  },
  data: () => ({ maxTasks: MAX_TASKS }),
  computed: {
    rows(): Task[] { return Array.isArray(this.tasks) ? this.tasks : []; },
  },
  methods: {
    tr(key: string) { return this.$t("service_design.refined." + key); },
    c(key: string, values: Record<string, unknown> = {}) { return this.$t("service_design.refined.config." + key, values); },
    progress(task: Task) {
      const value = Number(task?.progress);
      return Number.isFinite(value) ? Math.min(100, Math.max(0, Math.round(value))) : 0;
    },
    keyOf(task: Task) {
      const raw = toRaw(task);
      if (!rowKeys.has(raw)) rowKeys.set(raw, ++lastRowKey);
      return rowKeys.get(raw);
    },
    patch(index: number, change: Task) {
      if (!this.editable) return;
      this.$emit("update", this.rows.map((task, position) => {
        if (position !== index) return task;
        const next = { ...task, ...change };
        rowKeys.set(next, this.keyOf(task)!);
        return next;
      }));
    },
    add() {
      if (!this.editable || this.rows.length >= MAX_TASKS) return;
      this.$emit("update", [...this.rows, { title: "", progress: 0 }]);
      // Rows render inside the sortable list's slot, where template refs do not collect into an array.
      this.$nextTick(() => (Array.from(this.$el.querySelectorAll(".b-svc-tasks__title")).at(-1) as HTMLInputElement | undefined)?.focus());
    },
    remove(index: number) {
      if (this.editable) this.$emit("update", this.rows.filter((_, position) => position !== index));
    },
    move(index: number, offset: number) {
      const next = index + offset;
      if (!this.editable || next < 0 || next >= this.rows.length) return;
      const rows = [...this.rows];
      const [task] = rows.splice(index, 1);
      rows.splice(next, 0, task);
      this.$emit("update", rows);
      this.$nextTick(() => (this.$el.querySelectorAll(".b-svc-tasks__handle")[next] as HTMLElement | undefined)?.focus());
    },
  },
};
</script>

<style lang="scss" scoped>
.b-svc-tasks {
  &__list { margin: 0; padding: 0; list-style: none; }
  &__row {
    display: grid;
    grid-template-columns: 28px auto minmax(0, 1fr) 170px 32px;
    align-items: center;
    gap: 12px;
    padding-block: 8px;
    & + & { border-block-start: 1px solid var(--sd-modern-border); }
  }
  &__handle {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    inline-size: 28px;
    block-size: 36px;
    border-radius: 8px;
    color: var(--sd-modern-muted);
    cursor: grab;
    &:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 1px; }
  }
  &__number {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    inline-size: 22px;
    block-size: 22px;
    border-radius: 50%;
    background: var(--sd-modern-inset);
    font-size: 11px;
    font-weight: 600;
    color: var(--sd-modern-muted);
  }
  &__title {
    min-width: 0;
    block-size: 38px;
    border: 0;
    border-block-end: 1px solid rgba(var(--v-theme-on-surface), 0.28);
    outline: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 14px;
    font-weight: 500;
    &::placeholder { color: var(--sd-modern-muted); font-weight: 400; }
    &:focus { border-block-end: 2px solid rgb(var(--v-theme-primary)); }
  }
  &__progress {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    :deep(.v-slider) { flex: 1; margin: 0; }
    // Approved canvas: a neutral track with the primary fill.
    :deep(.v-slider-track__background) { background-color: rgba(var(--v-theme-on-surface), .1) !important; opacity: 1; }
    :deep(.v-input__control) { min-block-size: 32px; }
    > span { inline-size: 36px; text-align: end; font-size: 12px; color: var(--sd-modern-muted); font-variant-numeric: tabular-nums; }
  }
  &__remove { --sd-modern-icon-button-size: 32px; }
  &__empty {
    padding: 12px 14px;
    border: 1px dashed rgba(var(--v-theme-on-surface), 0.18);
    border-radius: 12px;
    color: var(--sd-modern-muted);
  }
  &__note { margin-block-start: 10px !important; font-size: 12px; line-height: 18px; color: var(--sd-modern-muted); }
}
@container service-inventory (max-width: 600px) {
  .b-svc-tasks__row {
    grid-template-columns: 28px minmax(0, 1fr) 32px;
    row-gap: 4px;
    > .b-svc-tasks__number { display: none; }
    > .b-svc-tasks__progress { grid-column: 2; }
  }
}
</style>
