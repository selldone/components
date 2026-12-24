<template>
  <!-- Task titles of one service: rename, reorder, add and remove. Progress is updated in Service progress. -->
  <div class="b-order-service-task-list">
    <draggable v-model="tasks" tag="ul" handle=".b-order-service-task-list__grip" :animation="200">
      <template #item="{ element, index }">
        <li>
          <v-btn icon variant="text" class="b-order-service-task-list__grip" :aria-label="$t('process_center.modern.service_task_reorder')" @keydown.up.prevent="move(index, -1)" @keydown.down.prevent="move(index, 1)">
            <b-order-processing-icon name="grip" :size="18" />
          </v-btn>
          <input v-model="element.title" type="text" :aria-label="$t('process_center.modern.service_task_title')" :placeholder="$t('process_center.modern.service_task_title')" @keydown.enter.prevent="add" />
          <v-btn icon variant="text" :aria-label="$t('process_center.modern.service_task_remove') + ' ' + element.title" @click="tasks = tasks.filter((task) => task !== element)">
            <b-order-processing-icon name="close" :size="18" />
          </v-btn>
        </li>
      </template>
    </draggable>
    <v-btn variant="text" color="primary" class="service-link b-order-service-task-list__add" @click="add">
      <template #prepend><b-order-processing-icon name="plus" :size="17" /></template>
      {{ $t("process_center.modern.service_task_add") }}
    </v-btn>
  </div>
</template>

<script setup lang="ts">
import { defineAsyncComponent, getCurrentInstance, nextTick } from "vue";
import BOrderProcessingIcon from "../../icon/BOrderProcessingIcon.vue";

const draggable = defineAsyncComponent(() => import("@selldone/components-vue/ui/sortable/USortableList.ts"));
const tasks = defineModel<{ title: string; progress: number }[]>({ required: true });
const root = getCurrentInstance()!;

function move(index: number, offset: number) {
  const next = index + offset;
  if (next < 0 || next >= tasks.value.length) return;
  const list = [...tasks.value];
  list.splice(next, 0, ...list.splice(index, 1));
  tasks.value = list;
}
async function add() {
  tasks.value = [...tasks.value, { title: "", progress: 0 }];
  await nextTick();
  (root.proxy!.$el as HTMLElement).querySelector<HTMLInputElement>("li:last-child input")?.focus();
}
</script>

<style lang="scss" scoped>
.b-order-service-task-list {
  overflow: hidden;
  border: 1px solid var(--sd-modern-border);
  border-radius: 10px;

  ul { margin: 0; padding: 0; list-style: none; }
  li { display: flex; align-items: center; gap: 4px; padding-inline: 2px 4px; border-block-end: 1px solid var(--sd-modern-border); }
  input {
    flex: 1;
    min-width: 0;
    height: 44px;
    padding: 0;
    border: 0;
    outline-offset: -2px;
    background: transparent;
    color: rgb(var(--v-theme-on-surface));
    font: inherit;
    font-size: 14px;
  }
  li .v-btn { --v-btn-height: 28px; flex: none; width: 40px; height: 40px; border-radius: 9px; }
  &__grip { cursor: grab; touch-action: none; }
  &__add.service-link.v-btn { min-height: 44px; margin-inline: 14px; }

  @media (max-width: 600px) { input { font-size: 16px; } }
}
</style>
