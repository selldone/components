<template>
  <!-- Tasks of one service. A tick finishes a task, the slider records a part of it; both save on their own. -->
  <ul class="b-order-service-tasks">
    <li v-for="(task, index) in tasks" :key="index" :class="{ 'b-order-service-tasks__part': task.progress > 0 && task.progress < 100, 'b-order-service-tasks__open': adjusting === index, 'b-order-service-tasks__done': task.progress >= 100 }">
      <button type="button" role="checkbox" :aria-checked="task.progress >= 100 ? 'true' : task.progress > 0 ? 'mixed' : 'false'" :disabled="readonly" @click="set(task, task.progress >= 100 ? 0 : 100)">
        <span class="b-order-service-tasks__box"><b-order-processing-icon v-if="task.progress >= 100" name="check" :size="14" /></span>
        <bdi>{{ task.title }}</bdi>
      </button>
      <label v-if="task.progress < 100 && (!readonly || task.progress > 0)" class="b-order-service-tasks__progress" @click="adjusting = index">
        <input
          type="range" min="0" max="100" step="5"
          :value="task.progress"
          :style="{ '--done': task.progress + '%' }"
          :disabled="readonly"
          :aria-label="$t('process_center.modern.service_task_progress', { title: task.title })"
          @input="set(task, Number($event.target.value))"
        />
        <span>{{ $n(task.progress / 100, { style: "percent" }) }}</span>
      </label>
    </li>
  </ul>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import BOrderProcessingIcon from "../../icon/BOrderProcessingIcon.vue";
import { serviceWork } from "../service/service-order";

export default {
  name: "BOrderServiceTaskChecklist",
  components: { BOrderProcessingIcon },
  props: {
    shop: { type: Object, required: true },
    basket: { type: Object, required: true },
    item: { type: Object, required: true },
    /** Set in the vendor panel, where the basket is the vendor's own order. */
    vendorId: { type: [String, Number], default: null },
    readonly: { type: Boolean, default: false },
    /** Tells the row that the item is saved, or changed again. */
    markSaved: { type: Function, required: true },
  },
  data: () => ({
    timer: null,
    saving: false,
    dirty: false,
    /** The task whose slider was opened by touching its "0%". */
    adjusting: null,
  }),
  computed: {
    tasks() {
      return serviceWork(this.item, null).tasks;
    },
  },
  beforeUnmount() {
    if (this.dirty) this.save();
  },
  methods: {
    set(task, progress) {
      if (this.readonly) return;
      // The other counters on the page read the same item, so they move at once.
      this.item.service_item = {
        ...this.item.service_item,
        tasks: this.tasks.map((row) => (row === task ? { ...row, progress } : { ...row })),
      };
      this.dirty = true;
      this.markSaved(this.item, false);
      clearTimeout(this.timer);
      this.timer = setTimeout(this.save, 600);
    },
    /** One request at a time; a change made meanwhile is sent after it. */
    async save() {
      clearTimeout(this.timer);
      if (this.saving) return;
      const { basket, item } = this;
      this.saving = true;
      this.dirty = false;
      try {
        const { data } = await axios.put(
          this.vendorId
            ? window.VAPI.PUT_MY_VENDOR_SERVICE_ITEM_TASKS(this.vendorId, basket.id, item.id)
            : window.API.PUT_SERVICE_ITEM_TASKS(this.shop.id, basket.id, item.id),
          { tasks: this.tasks },
        );
        if (data.error) NotificationService.showErrorAlert(null, data.error_msg);
        else if (!this.dirty) {
          item.service_item = data.service_item;
          this.markSaved(item);
        }
      } catch (error) {
        NotificationService.showLaravelError(error);
      } finally {
        this.saving = false;
        if (this.dirty) this.save();
      }
    },
  },
};
</script>

<style lang="scss" scoped>
.b-order-service-tasks {
  margin: 0;
  padding: 0;
  list-style: none;

  li { display: flex; align-items: center; gap: 10px; }
  button {
    display: flex;
    flex: 1;
    align-items: center;
    gap: 11px;
    min-width: 0;
    min-height: 38px;
    padding: 0;
    border: 0;
    border-radius: 7px;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 14px;
    line-height: 20px;
    text-align: start;
    overflow-wrap: anywhere;
    &:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 2px; }
  }
  &__box {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    width: 22px;
    height: 22px;
    border: 1.5px solid rgba(var(--v-theme-on-surface), 0.5);
    border-radius: 7px;
  }
  button:hover:enabled &__box { border-color: var(--service-ok); }
  &__done {
    button { color: var(--sd-modern-muted); }
    .b-order-service-tasks__box { border-color: var(--service-ok); background: var(--service-ok); color: rgb(var(--v-theme-surface)); }
  }
  &__part .b-order-service-tasks__box {
    border: 2px solid var(--service-ok);
    &::before { content: ""; width: 8px; height: 2.5px; border-radius: 2px; background: var(--service-ok); }
  }

  &__progress {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 10px;
    > span { min-width: 34px; font-size: 13px; font-weight: 500; text-align: end; }
    input {
      width: 110px;
      height: 18px;
      margin: 0;
      appearance: none;
      border-radius: 9px;
      background: linear-gradient(calc(90deg * var(--service-reading)), var(--service-ok) var(--done), rgba(var(--v-theme-on-surface), 0.12) var(--done)) center / 100% 4px no-repeat;
      cursor: pointer;
      &:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 2px; }
      &::-webkit-slider-thumb { width: 16px; height: 16px; appearance: none; border: 2px solid var(--service-ok); border-radius: 50%; background: rgb(var(--v-theme-surface)); }
      &::-moz-range-thumb { box-sizing: border-box; width: 16px; height: 16px; border: 2px solid var(--service-ok); border-radius: 50%; background: rgb(var(--v-theme-surface)); }
      &:disabled { cursor: default; &::-webkit-slider-thumb { visibility: hidden; } &::-moz-range-thumb { visibility: hidden; } }
    }
  }
  // A task that has not started shows its slider only when it is reached for.
  @media (hover: hover) {
    li:not(.b-order-service-tasks__part, .b-order-service-tasks__open, :hover, :focus-within) .b-order-service-tasks__progress { opacity: 0; }
  }
  @media (hover: none) {
    li:not(.b-order-service-tasks__part, .b-order-service-tasks__open) .b-order-service-tasks__progress { > input { display: none; } > span { color: var(--sd-modern-muted); font-weight: 400; } }
  }
  @media (max-width: 600px), (pointer: coarse) {
    button { min-height: 44px; }
    &__progress { min-height: 44px; input { width: 70px; height: 44px; } }
  }
}
</style>
