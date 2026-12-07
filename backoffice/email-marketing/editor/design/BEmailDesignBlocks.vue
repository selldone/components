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

<template>
  <!-- Design tab left panel: add sections, header/footer, or start from a template. -->
  <aside class="sd-modern-widget b-email-design-blocks text-start">
    <v-btn-toggle
      v-model="mode"
      class="sd-modern-segmented b-email-design-blocks__switch"
      :aria-label="t('left_panel')"
      mandatory
      ><v-btn value="blocks" prepend-icon="grid_view">{{ t("blocks") }}</v-btn
      ><v-btn value="templates" prepend-icon="auto_awesome_mosaic">{{
        t("templates")
      }}</v-btn></v-btn-toggle
    >

    <template v-if="mode === 'blocks'">
      <h3 class="b-email-design-blocks__cap">{{ t("add_section") }}</h3>
      <div class="b-email-design-blocks__tiles">
        <!-- Click adds after the selected block (or at the end); dragging drops it where you let go. -->
        <button
          v-for="tile in tiles"
          :key="tile.key"
          type="button"
          class="b-email-design-blocks__tile"
          :disabled="disabled"
          :draggable="!disabled"
          @dragstart="(e) => onDragStart(e, tile.key)"
          @click="$emit('add', tile.key)"
        >
          <span aria-hidden="true"
            ><v-icon size="17">{{ tile.icon }}</v-icon></span
          >
          <strong>{{ tile.title }}</strong>
          <small>{{ tile.help }}</small>
        </button>
      </div>
      <p class="b-email-design-blocks__help">{{ t("add_help") }}</p>

      <h3 class="b-email-design-blocks__cap">{{ t("header_footer") }}</h3>
      <u-smart-toggle
        :model-value="hasHeader"
        :disabled="disabled"
        false-gray
        :true-title="$t('email_builder.workspace.header')"
        :false-title="$t('email_builder.workspace.header')"
        :true-description="t('header_help')"
        :false-description="t('header_help')"
        @update:model-value="(v) => $emit('update:hasHeader', v)"
      />
      <u-smart-toggle
        :model-value="hasFooter"
        :disabled="disabled"
        false-gray
        :true-title="$t('email_builder.workspace.footer')"
        :false-title="$t('email_builder.workspace.footer')"
        :true-description="t('footer_help')"
        :false-description="t('footer_help')"
        @update:model-value="(v) => $emit('update:hasFooter', v)"
      />

      <h3 class="b-email-design-blocks__cap">{{ t("personalize") }}</h3>
      <div class="b-email-design-blocks__tags">
        <!-- mousedown.prevent keeps the cursor where the tag goes. -->
        <button
          v-for="tag in tags"
          :key="tag.key"
          type="button"
          :disabled="disabled"
          @mousedown.prevent
          @click="$emit('insert-tag', tag.key)"
        >
          <v-icon size="13" aria-hidden="true">sell</v-icon>{{ tag.title }}
        </button>
      </div>
      <p class="b-email-design-blocks__help">{{ t("personalize_help") }}</p>
    </template>

    <template v-else>
      <h3 class="b-email-design-blocks__cap">{{ t("template_title") }}</h3>
      <p class="b-email-design-blocks__help">{{ t("template_help") }}</p>
      <div class="b-email-design-blocks__templates">
        <button
          v-for="template in EMAIL_TEMPLATES"
          :key="template.id"
          type="button"
          class="b-email-design-blocks__template"
          :disabled="disabled"
          @click="$emit('apply-template', template.id)"
        >
          <span
            class="b-email-design-blocks__thumb"
            :style="{ '--hue': template.color_1 }"
            aria-hidden="true"
            ><span /><span /><span /><span><i /><i /></span
          ></span>
          <span>{{ $t(`email_builder.templates.${template.id}.name`) }}</span>
        </button>
      </div>

      <h3 class="b-email-design-blocks__cap">{{ t("reuse_title") }}</h3>
      <p v-if="busy_past" class="b-email-design-blocks__help" role="status">
        {{ $t("global.commons.please_wait") }}
      </p>
      <p v-else-if="past_error" class="b-email-design-blocks__help" role="alert">
        {{ t("reuse_error") }}
      </p>
      <p v-else-if="!past.length" class="b-email-design-blocks__help">
        {{ t("reuse_empty") }}
      </p>
      <ul v-else class="b-email-design-blocks__past">
        <li v-for="item in past" :key="item.id">
          <span>
            <strong :title="item.name">{{ item.name }}</strong>
            <small>{{
              item.sent
                ? t("sent_on", { date: getLocalTimeString(item.updated_at, true, false, true) })
                : t("draft_on", { date: getLocalTimeString(item.updated_at, true, false, true) })
            }}</small>
          </span>
          <v-btn
            class="sd-modern-button sd-modern-button--inline"
            variant="text"
            color="primary"
            :disabled="disabled"
            @click="$emit('use-design', item.id)"
            >{{ t("use_design") }}</v-btn
          >
        </li>
      </ul>
    </template>
  </aside>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import USmartToggle from "../../../../ui/smart/toggle/USmartToggle.vue";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";
import { EMAIL_TEMPLATES } from "./EmailTemplates.ts";
import { EMAIL_BLOCKS, EMAIL_DRAG_BLOCK } from "./EmailBlocks.ts";

export default defineComponent({
  name: "BEmailDesignBlocks",
  components: { USmartToggle },
  mixins: [DateMixin],
  props: {
    shop: { type: Object, required: true },
    email: { type: Object, default: null },
    hasHeader: { type: Boolean, default: false },
    hasFooter: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
  },
  emits: ["add", "apply-template", "use-design", "insert-tag", "update:hasHeader", "update:hasFooter"],
  data() {
    return {
      mode: "blocks",
      EMAIL_TEMPLATES,
      past: [],
      busy_past: false,
      past_error: false,
      past_loaded_for: null,
    };
  },
  computed: {
    tags() {
      return ["first_name", "shop_name"].map((key) => ({
        key,
        title: this.t("tag_" + key),
      }));
    },
    tiles() {
      return EMAIL_BLOCKS.map((block) => ({
        key: block.key,
        icon: block.icon,
        title: this.t(`block.${block.key}`),
        help: this.t(`block_help.${block.key}`),
      }));
    },
  },
  watch: {
    mode(mode) {
      if (mode === "templates") this.fetchPast();
    },
  },
  methods: {
    t(key, params = {}) {
      return this.$t(`email_builder.design.${key}`, params);
    },
    onDragStart(event, key) {
      if (this.disabled || !event.dataTransfer) return;
      event.dataTransfer.setData(EMAIL_DRAG_BLOCK, key);
      event.dataTransfer.setData("text/plain", "");
      event.dataTransfer.effectAllowed = "copy";
    },
    // Latest other campaigns of this shop, newest first, for "Use design".
    async fetchPast() {
      const shopId = this.shop?.id;
      if (!shopId || this.busy_past || this.past_loaded_for === shopId) return;
      this.busy_past = true;
      this.past_error = false;
      try {
        const { data } = await axios.get(window.API.GET_EMAILS(shopId), {
          params: { offset: 0, limit: 6, sortBy: "updated_at", sortDesc: true },
        });
        if (shopId !== this.shop?.id) return;
        if (data.error) throw data.error_msg;
        this.past = (data.emails || [])
          .filter((item) => item.id !== this.email?.id)
          .slice(0, 5);
        this.past_loaded_for = shopId;
      } catch (e) {
        this.past_error = true;
      } finally {
        this.busy_past = false;
      }
    },
  },
});
</script>

<style lang="scss" scoped>
.b-email-design-blocks {
  padding: 16px 16px 18px;
  font-size: 13px;
  line-height: 20px;

  &__switch {
    width: 100%;
    :deep(.v-btn) {
      flex: 1 1 0;
    }
  }

  &__cap {
    margin: 18px 0 8px;
    font-size: 10px;
    font-weight: 400;
    line-height: 15px;
    letter-spacing: 0.65px;
    text-transform: uppercase;
    color: var(--sd-modern-muted);
  }

  &__help {
    margin: 8px 0 0;
    font-size: 12px;
    line-height: 17px;
    color: var(--sd-modern-muted);
  }

  &__tiles {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  &__tile {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    min-height: 88px;
    padding: 10px 11px;
    border-radius: 13px;
    border: 1px solid var(--sd-modern-border-strong, rgba(22, 24, 29, 0.22));
    background: rgb(var(--v-theme-surface));
    color: inherit;
    text-align: start;
    cursor: pointer;
    font: inherit;

    > span {
      display: grid;
      place-items: center;
      width: 30px;
      height: 30px;
      border-radius: 9px;
      background: rgba(var(--v-theme-on-surface), 0.05);
    }
    strong {
      font-size: 13px;
      line-height: 18px;
      font-weight: 500;
    }
    small {
      font-size: 11px;
      line-height: 15px;
      color: var(--sd-modern-muted);
    }
    &:hover:not(:disabled),
    &:focus-visible {
      border-color: rgb(var(--v-theme-primary));
    }
    &[draggable="true"] {
      cursor: grab;
    }
    &:active[draggable="true"] {
      cursor: grabbing;
    }
    &:disabled {
      cursor: not-allowed;
      opacity: 0.55;
    }
  }

  &__tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    > button {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 30px;
      padding: 0 10px;
      border-radius: 8px;
      border: 1px solid var(--sd-modern-border-strong, rgba(22, 24, 29, 0.22));
      background: rgb(var(--v-theme-surface));
      color: inherit;
      font: 500 12px/1 inherit;
      cursor: pointer;
      &:hover:not(:disabled),
      &:focus-visible {
        border-color: rgb(var(--v-theme-primary));
      }
      &:disabled {
        cursor: not-allowed;
        opacity: 0.55;
      }
    }
  }

  &__templates {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
    margin-top: 10px;
  }

  &__template {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 6px;
    border-radius: 13px;
    border: 1px solid var(--sd-modern-border);
    background: rgb(var(--v-theme-surface));
    color: inherit;
    text-align: start;
    cursor: pointer;
    font: 500 12px/16px inherit;
    > span:last-child {
      padding: 0 2px 2px;
    }
    &:hover:not(:disabled),
    &:focus-visible {
      border-color: rgb(var(--v-theme-primary));
    }
    &:disabled {
      cursor: not-allowed;
      opacity: 0.55;
    }
  }

  &__thumb {
    display: flex;
    flex-direction: column;
    gap: 4px;
    height: 92px;
    padding: 7px;
    border-radius: 10px;
    box-sizing: border-box;
    background: rgba(var(--v-theme-on-surface), 0.04);
    > span {
      height: 4px;
      border-radius: 2px;
      background: #d9dce1;
    }
    > span:nth-child(1) {
      height: 30px;
      border-radius: 5px;
      background: var(--hue);
    }
    > span:nth-child(2) {
      width: 80%;
      background: #c9cdd4;
    }
    > span:nth-child(3) {
      width: 62%;
    }
    > span:nth-child(4) {
      display: flex;
      gap: 4px;
      height: 16px;
      margin-top: auto;
      background: none;
      > i {
        flex: 1;
        border-radius: 3px;
        background: #e3e5e9;
      }
    }
  }

  &__past {
    list-style: none;
    margin: 0;
    padding: 0;
    li {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 48px;
      & + li {
        border-top: 1px solid var(--sd-modern-border);
      }
      > span {
        display: flex;
        flex-direction: column;
        flex: 1;
        min-width: 0;
      }
      strong {
        font-weight: 500;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      small {
        font-size: 12px;
        line-height: 17px;
        color: var(--sd-modern-muted);
      }
    }
  }
}
</style>
