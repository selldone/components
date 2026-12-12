<template>
  <v-dialog
    :model-value="modelValue"
    :theme="USER()?.preferences?.dark ? 'dark' : undefined"
    :aria-labelledby="`${$.uid}-catalog-help-title`"
    fullscreen
    transition="dialog-bottom-transition"
    @after-leave="active = 0"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <template #activator="{ props }">
      <slot name="activator" :props="props" />
    </template>
    <v-card class="b-products-help sd-modern-canvas text-start" :dir="direction">
      <header class="b-products-help__header">
        <div class="b-products-help__header-inner">
          <v-icon size="24" aria-hidden="true">menu_book</v-icon>
          <h1 :id="`${$.uid}-catalog-help-title`">{{ $t('product_panel.workspace.help.title') }}</h1>
          <v-btn
            icon
            variant="text"
            class="sd-modern-icon-button"
            :aria-label="$t('global.actions.close')"
            @click="$emit('update:modelValue', false)"
          >
            <v-icon aria-hidden="true">close</v-icon>
            <v-tooltip activator="parent" location="top" content-class="sd-modern-tooltip text-start">{{ $t('global.actions.close') }}</v-tooltip>
          </v-btn>
        </div>
      </header>
      <div ref="scroll" class="b-products-help__scroll" role="region" tabindex="0" :aria-labelledby="`${$.uid}-catalog-help-title`">
        <main class="b-products-help__content" dir="ltr">
          <nav :dir="direction" :aria-label="$t('product_panel.workspace.help.topics')">
            <div
              ref="tabs"
              class="sd-modern-section-nav"
              :class="{ 'sd-modern-section-nav--row': mobile }"
              role="tablist"
              :aria-label="$t('product_panel.workspace.help.topics')"
              :aria-orientation="mobile ? 'horizontal' : 'vertical'"
              @keydown="onTabKey"
            >
              <button
                v-for="(item, index) in topics"
                :id="`${$.uid}-guide-${item.key}`"
                :key="item.key"
                type="button"
                role="tab"
                class="sd-modern-section-nav__item"
                :aria-current="index === active ? 'location' : undefined"
                :aria-selected="index === active"
                :aria-controls="`${$.uid}-guide-lesson`"
                :tabindex="index === active ? 0 : -1"
                @click="selectTopic(index)"
              >
                <v-icon size="19" aria-hidden="true">{{ item.icon }}</v-icon>
                {{ $t(`product_panel.workspace.help.${item.key}.label`) }}
              </button>
            </div>
          </nav>

          <article
            :id="`${$.uid}-guide-lesson`"
            :dir="direction"
            class="sd-modern-widget b-products-help__lesson"
            role="tabpanel"
            :aria-labelledby="`${$.uid}-guide-${topic}`"
            tabindex="0"
          >
            <h2>{{ $t(`product_panel.workspace.help.${topic}.title`) }}</h2>
            <figure class="b-products-help__figure">
              <b-products-guide-scene :key="topic" :topic="topic" />
              <figcaption>{{ $t(`product_panel.workspace.help.${topic}.caption`) }}</figcaption>
            </figure>
            <ol class="sd-modern-steps">
              <li v-for="step in 3" :key="step" class="sd-modern-step">
                <span class="sd-modern-step__number" aria-hidden="true">{{ $n(step) }}</span>
                <div>
                  <h3 class="sd-modern-step__title">{{ $t(`product_panel.workspace.help.${topic}.step${step}`) }}</h3>
                  <p class="sd-modern-step__body">{{ $t(`product_panel.workspace.help.${topic}.body${step}`) }}</p>
                </div>
              </li>
            </ol>
            <aside class="sd-modern-notice">
              <v-icon size="19" aria-hidden="true">tips_and_updates</v-icon>
              <span class="sd-modern-notice__content">{{ $t(`product_panel.workspace.help.${topic}.tip`) }}</span>
            </aside>

            <footer class="b-products-help__footer">
              <span>{{ $n(active + 1) }} / {{ $n(topics.length) }}</span>
              <v-btn
                class="sd-modern-button sd-modern-button--inline b-products-help__next"
                color="primary"
                variant="text"
                :append-icon="direction === 'rtl' ? 'arrow_back' : 'arrow_forward'"
                @click="selectTopic(nextTopic, true)"
              >
                {{ $t(`product_panel.workspace.help.${topics[nextTopic].key}.label`) }}
              </v-btn>
            </footer>
            <p class="b-products-help__permission">{{ $t('product_panel.workspace.help.permission_note') }}</p>
          </article>
        </main>
      </div>
    </v-card>
  </v-dialog>
</template>

<script lang="ts">
import BProductsGuideScene from "./BProductsGuideScene.vue";

export default {
  name: "BProductsWorkspaceHelp",
  components: { BProductsGuideScene },
  props: { modelValue: { type: Boolean, default: false } },
  emits: ["update:modelValue"],
  data() {
    return {
      active: 0,
      topics: [
        { key: "create", icon: "library_add" },
        { key: "photos", icon: "photo_library" },
        { key: "stock", icon: "inventory_2" },
        { key: "sorting", icon: "manage_search" },
        { key: "categories", icon: "drive_file_move" },
        { key: "bulk", icon: "checklist" },
        { key: "importing", icon: "import_export" },
        { key: "filters", icon: "tune" },
        { key: "status", icon: "restore" },
      ],
    };
  },
  computed: {
    topic() {
      return this.topics[this.active].key;
    },
    nextTopic() {
      return (this.active + 1) % this.topics.length;
    },
    direction() {
      return this.$vuetify.locale.isRtl ? "rtl" : "ltr";
    },
    mobile() {
      return this.$vuetify.display.width < 800;
    },
  },
  methods: {
    selectTopic(index: number, focus = false) {
      this.active = index;
      const tab = this.$refs.tabs.children[index];
      if (focus) tab.focus({ preventScroll: true });
      if (this.mobile) tab.scrollIntoView({ block: "nearest", inline: "center" });
      this.$refs.scroll.scrollTop = 0;
    },
    onTabKey(event: KeyboardEvent) {
      const rtl = this.direction === "rtl";
      const next = this.mobile ? (rtl ? "ArrowLeft" : "ArrowRight") : "ArrowDown";
      const previous = this.mobile ? (rtl ? "ArrowRight" : "ArrowLeft") : "ArrowUp";
      const count = this.topics.length;
      let index = this.active;
      if (event.key === next) index = this.nextTopic;
      else if (event.key === previous) index = (index + count - 1) % count;
      else if (event.key === "Home") index = 0;
      else if (event.key === "End") index = count - 1;
      else return;
      event.preventDefault();
      this.selectTopic(index, true);
    },
  },
};
</script>

<style lang="scss" scoped>
.b-products-help.v-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  padding: 0 !important;
  border-radius: 0 !important;
  color: rgb(var(--v-theme-on-surface));
  font-size: var(--sd-modern-font-body, 14px);
  line-height: 23px;
}
.b-products-help {
  &__header { z-index: 2; flex: 0 0 auto; background: rgb(var(--v-theme-surface)); border-block-end: 1px solid var(--sd-modern-border); }
  &__header-inner, &__content { width: 100%; max-width: 1088px; margin-inline: auto; padding: 24px; }
  &__header-inner { display: flex; align-items: center; gap: 12px; padding-block: 16px; }
  &__header h1 { flex: 1; min-width: 0; margin: 0; font-size: 20px; font-weight: 500; line-height: 28px; }
  &__scroll { flex: 1; min-height: 0; overflow-y: auto; }
  &__scroll:focus-visible, &__lesson:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: -2px; }
  // The rail stays on the left. Both columns use the reader's own text direction.
  &__content { display: grid; grid-template-columns: 220px minmax(0, 1fr); align-items: start; gap: 24px; }
  &__content nav { min-width: 0; position: sticky; inset-block-start: 18px; z-index: 1; }
  &__content .sd-modern-section-nav__item { min-height: 44px; padding-inline: 12px; font-size: var(--sd-modern-font-body); line-height: 21px; gap: 12px; }
  &__lesson.sd-modern-widget { min-width: 0; padding: 28px 32px 22px; border-radius: 18px; margin: 0; }
  &__lesson h2 { margin: 0; font-size: 24px; font-weight: 600; line-height: 32px; letter-spacing: normal; }
  &__figure { margin: 20px 0 22px; }
  &__figure figcaption { margin-block-start: 12px; color: var(--sd-modern-muted); }
  &__lesson .sd-modern-step + .sd-modern-step { margin-block-start: 14px; padding-block-start: 14px; }
  &__lesson .sd-modern-step__body { margin: 2px 0 0; font-size: var(--sd-modern-font-body); line-height: 23px; }
  &__lesson .sd-modern-notice { margin-block-start: 20px; padding: 14px 16px; gap: 10px; }
  &__footer { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-block-start: 12px; color: var(--sd-modern-muted); font-size: var(--sd-modern-font-small); }
  &__permission { margin: 10px 0 0; border-block-start: 1px solid var(--sd-modern-border); padding-block-start: 14px; color: var(--sd-modern-muted); font-size: var(--sd-modern-font-small); line-height: 21px; }
  @media (max-height: 600px) {
    &__content nav { position: static; }
  }
  @media (max-width: 799px) {
    &__header-inner { padding: 12px 16px; }
    &__header h1 { font-size: 18px; line-height: 24px; }
    &__content { grid-template-columns: minmax(0, 1fr); padding: 0 12px 16px; gap: 0; }
    &__content nav { inset-block-start: 0; padding: 14px 6px; background: var(--sd-modern-canvas-color); }
    &__content .sd-modern-section-nav--row { scrollbar-width: thin; }
    &__lesson { scroll-margin-block-start: 86px; }
    &__lesson.sd-modern-widget { padding: 20px 16px; }
    &__lesson h2 { font-size: 21px; line-height: 29px; }
    &__figure { margin-block: 16px; }
  }
}
</style>
