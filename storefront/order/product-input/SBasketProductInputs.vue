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
  <div :class="{ 's-basket-product-inputs--modern-readonly': isModernReadonly, 'service-fields': serviceForm }">
    <div
      v-for="(item, index) in product.inputs"
      :key="item.name"
      :class="{
        'service-fields__field': serviceForm,
        's-basket-product-inputs__field': isModernReadonly,
        's-basket-product-inputs__field--wide': isModernReadonly && ['note', 'file'].includes(item.type),
        's-basket-product-inputs__field--empty': isModernReadonly && item.type === 'file' && !getFiles(item.name).length,
      }"
    >
      <strong v-if="serviceForm && ['file', 'select', 'switch'].includes(item.type)">
        {{ item.title || item.name }}
      </strong>
      <template v-if="isModernReadonly && (!item.type || ['text', 'select', 'switch'].includes(item.type))">
        <div class="s-basket-product-inputs__label">{{ item.title || item.name }}</div>
        <div class="s-basket-product-inputs__value">
          <template v-if="hasAnswer(item)">
            <v-icon
              v-if="item.type === 'switch' && typeof message[item.name] === 'boolean'"
              size="18"
              aria-hidden="true"
            >{{ message[item.name] ? "check" : "close" }}</v-icon>
            <button
              v-copy
              type="button"
              class="s-basket-product-inputs__copy"
              :aria-label="$t('global.actions.copy') + ': ' + answerText(item)"
            ><bdi>{{ answerText(item) }}</bdi></button>
          </template>
          <span v-else class="s-basket-product-inputs__missing">{{ $t("order_input.not_provided") }}</span>
        </div>
      </template>
      <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Note ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->
      <div v-else-if="item.type === 'note'" v-html="convertToHtml(item.title)"></div>

      <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Normal ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

      <label v-else-if="serviceForm && (!item.type || item.type === 'text')">
        <strong>{{ item.title || item.name }}</strong>
        <input
          v-model="message[item.name]"
          type="text"
          autocomplete="off"
          :disabled="disabled"
          :placeholder="item.hint"
          @input="$emit('update:modelValue', message)"
        />
      </label>

      <v-text-field
        v-else-if="!item.type || item.type === 'text'"
        v-model="message[item.name]"
        :disabled="readonly"
        :label="item.title"
        :persistent-placeholder="!!item.hint"
        :placeholder="item.hint"
        :style="{ 'animation-delay': `${index * 150}ms` }"
        append-inner-icon="fa:fas fa-copy"
        variant="outlined"
        @update:model-value="$emit('update:modelValue', message)"
        @click:append-inner="copyToClipboard(message[item.name])"
      />

      <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ Select ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

      <div
        v-else-if="serviceForm && (item.type === 'switch' || shortChoices(item))"
        class="service-fields__choices"
        role="group"
        :aria-label="item.title || item.name"
      >
        <button
          v-for="value in item.type === 'switch' ? [true, false] : item.selects"
          :key="String(value)"
          type="button"
          :disabled="disabled"
          :aria-pressed="message[item.name] === value"
          @click.stop="choose(item, value)"
        >
          <template v-if="item.type === 'switch'">
            {{ $t(value ? 'global.actions.yes' : 'global.actions.no') }}
            <small v-if="value ? item.hint_true : item.hint_false">
              {{ value ? item.hint_true : item.hint_false }}
            </small>
          </template>
          <bdi v-else>{{ value }}</bdi>
        </button>
      </div>

      <v-select
        v-else-if="item.type === 'select'"
        v-model="message[item.name]"
        :chips="item.multiple"
        :disabled="readonly || disabled"
        :items="item.selects"
        :label="serviceForm ? undefined : item.title"
        :aria-label="serviceForm ? item.title || item.name : undefined"
        :hide-details="serviceForm ? 'auto' : false"
        :clearable="serviceForm"
        :multiple="item.multiple"
        :persistent-placeholder="!!item.hint"
        :placeholder="item.hint"
        :style="{ 'animation-delay': `${index * 150}ms` }"
        variant="outlined"
        @update:model-value="$emit('update:modelValue', message)"
      />

      <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ switch ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

      <u-smart-switch
        v-else-if="item.type === 'switch'"
        v-model="message[item.name]"
        :disabled="readonly"
        :false-description="item.hint_false"
        :false-title="$t('global.actions.no')"
        :label="item.title"
        :true-description="item.hint_true"
        :true-title="$t('global.actions.yes')"
        class="mx-3 mt-3 mb-5"
        false-icon="close"
        true-icon="check"
        @change="$forceUpdate()"
      >
      </u-smart-switch>
      <!-- ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ File ▅▅▅▅▅▅▅▅▅▅▅▅▅▅ -->

      <div
        v-else-if="isModernReadonly && item.type === 'file' && getFiles(item.name).length"
        class="s-basket-product-inputs__label"
      >{{ item.title || item.name }}</div>

      <v-file-input
        v-else-if="
          item.type === 'file' &&
          !readonly &&
          (item.multiple || !getFiles(item.name).length)
        "
        v-model="files[item.name]"
        :disabled="disabled"
        :chips="item.multiple"
        :label="serviceForm ? undefined : item.title"
        :aria-label="serviceForm ? item.title || item.name : undefined"
        :multiple="item.multiple"
        :persistent-placeholder="!!item.hint"
        :placeholder="item.hint"
        :rules="[]"
        :style="{ 'animation-delay': `${index * 150}ms` }"
        append-inner-icon="attach_file"
        :accept="fileRules?.[item.name]?.accept"
        :messages="serviceForm ? fileRules?.[item.name]?.hint : 'Max file size: 20MB'"
        :error-messages="fileRules?.[item.name]?.error"
        prepend-icon=""
        show-size
        single-line
        variant="outlined"
        @update:model-value="$emit('update:modelValue', message)"
      />

      <small v-if="serviceForm && item.hint && (shortChoices(item) || item.type === 'switch')">
        {{ item.hint }}
      </small>
      <v-fade-transition
        v-if="!serviceForm || getFiles(item.name).length"
        class="border-between-vertical"
        group
        hide-on-leave
        tag="div"
      >
        <div v-for="f in getFiles(item.name)" :key="f.id" class="p-2">
          <div class="d-flex align-center mnh">
            <img
              v-if="FileHelper.GetFileIcon(f.filename)"
              :src="FileHelper.GetFileIcon(f.filename)"
              class="me-2 -thin -gray flex-grow-0"
              height="24"
              width="24"
            />
            <v-icon v-else class="me-2 -thin -gray flex-grow-0" color="primary"
              >attach_file
            </v-icon>

            <div class="flex-grow-1">
              <b>
                {{ f.filename }}
              </b>
              <v-list-subheader class="p-0" style="height: auto">
                {{ numeralFormat(f.size, "0.[0] b") }}
                <span class="mx-1">/</span>
                <span :title="getLocalTimeString(f.created_at)">{{
                  getFromNowString(f.created_at)
                }}</span>
              </v-list-subheader>
            </div>

            <!-- Delete -->
            <v-btn
              v-if="!readonly"
              :aria-label="$t('global.actions.delete')"
              :disabled="disabled"
              :loading="busy_delete === f.id"
              color="red"
              icon
              variant="text"
              @click="deleteFile(f)"
            >
              <v-icon>close</v-icon>
            </v-btn>

            <!-- Download -->
            <v-btn
              v-if="isAdmin"
              :loading="busy_download === f.id"
              color="primary"
              icon
              variant="text"
              @click="downloadFile(f)"
            >
              <v-icon>download</v-icon>
            </v-btn>
          </div>
        </div>
      </v-fade-transition>
    </div>
  </div>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

import { FileHelper } from "@selldone/core-js/utils/file/FileHelper.ts";
import USmartSwitch from "../../../ui/smart/switch/USmartSwitch.vue";
import {
  FORM_BUILDER_TAGS,
  SmartConvertTextToHtml,
} from "@selldone/core-js/helper/html/HtmlHelper";
import DateMixin from "@selldone/components-vue/mixin/date/DateMixin.ts";


export default {
  name: "SBasketProductInputs",
  mixins: [DateMixin ],
  components: { USmartSwitch },

  emits: ["update:modelValue", "update:files", "onDeleteFile"],
  props: {
    modelValue: {},
    product: {
      require: true,
      type: Object,
    },
    readonly: {
      default: false,
      type: Boolean,
    },
    modern: {
      default: false,
      type: Boolean,
    },
    isAdmin: {
      default: false,
      type: Boolean,
    },
    files: {},
    uploadedFiles: {},
    serviceForm: Boolean,
    disabled: Boolean,
    fileRules: Object,
  },
  data: () => ({
    FileHelper: FileHelper,
    message: {},

    busy_delete: null,
    busy_download: null,
  }),

  computed: {
    isModernReadonly() {
      return this.modern && this.readonly;
    },
  },

  watch: {
    modelValue() {
      this.message = this.modelValue;
    },
  },

  created() {
    this.message = this.modelValue;

    let files = {};

    // Set default values:
    try {
      this.product.inputs.forEach((input) => {
        if (!this.isModernReadonly && (this.serviceForm ? input.default != null : input.default) && this.message[input.name] === undefined) {
          this.message[input.name] = input.default;
        }
        // Initial files:
        if (input.type === "file") {
          files[input.name] = null;
        }
      });
    } catch (e) {
      console.error(e);
    }

    this.$emit("update:files", files);
  },

  methods: {
    shortChoices(item) {
      return item.type === "select" && !item.multiple && Array.isArray(item.selects) &&
        item.selects.length >= 2 && item.selects.length <= 3 &&
        item.selects.every((choice) => typeof choice === "string" && choice.length <= 28);
    },
    choose(item, value) {
      this.message[item.name] = this.message[item.name] === value ? null : value;
      this.$emit("update:modelValue", this.message);
    },
    hasAnswer(item) {
      const value = this.message[item.name];
      return value !== undefined && value !== null && value !== "" &&
        (!Array.isArray(value) || value.length > 0);
    },
    answerText(item) {
      const value = this.message[item.name];
      if (item.type === "switch" && typeof value === "boolean")
        return this.$t(value ? "global.actions.yes" : "global.actions.no");
      return Array.isArray(value) ? value.join(", ") : String(value);
    },
    getFiles(key) {
      if (!this.uploadedFiles) return [];
      return (
        this.uploadedFiles && this.uploadedFiles.filter((f) => f.key === key)
      );
    },
    deleteFile(file_item) {
      this.busy_delete = file_item.id;
      axios
        .delete(
          window.XAPI.DELETE_BASKET_ITEM_FILE(
            this.getShop().name,
            file_item.basket_id,
            file_item.id,
          ),
        )
        .then(({ data }) => {
          if (!data.error) {
            this.$emit("onDeleteFile", {
              item_id: file_item.item_id,
              file_id: file_item.id,
            });
            NotificationService.showSuccessAlert(null, this.serviceForm ? this.$t("global.commons.deleted") : "File removed successfully!");
          } else {
            NotificationService.showErrorAlert(null, data.error_msg);
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_delete = null;
        });
    },

    downloadFile(file_item) {
      this.busy_download = file_item.id;
      axios
        .get(
          window.API.GET_BASKET_ITEM_FILE_DOWNLOAD_LINK(
            this.getShop().id,
            file_item.basket_id,
            file_item.id,
          ),
        )
        .then(({ data }) => {
          if (!data.error) {
            window.open(data.url, "_blank").focus();

            NotificationService.showSuccessAlert(
              null,
              "The secure download link has been generated successfully!",
            );
          } else {
            NotificationService.showErrorAlert(null, data.error_msg);
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_download = null;
        });
    },

    convertToHtml(message) {
      return SmartConvertTextToHtml(message, false, false, FORM_BUILDER_TAGS);
    },
  },
};
</script>

<style lang="scss" scoped>
.service-fields {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 21px;
  container-type: inline-size;
  &__field, label {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 9px;
  }
  strong { font-weight: 650; }
  small, input::placeholder { color: var(--sub); }
  small { font-size: 12.5px; font-weight: 400; }
  &__choices {
    display: grid;
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
    gap: 7px;
  }
  &__choices button, input {
    min-height: 44px;
    min-width: 0;
    padding: 8px 11px;
    border: 1px solid var(--line);
    border-radius: 13px;
    color: var(--ink);
    background: var(--paper);
    font: inherit;
    &:focus-visible { outline: 2px solid var(--brand); outline-offset: 2px; }
    &:enabled:hover { border-color: var(--brand); }
  }
  &__choices button {
    display: grid;
    align-content: center;
    padding-inline: 5px;
    font-weight: 550;
    &[aria-pressed="true"] {
      border-color: var(--brand);
      background: var(--tone);
      box-shadow: inset 0 0 0 .5px var(--brand);
      color: var(--brand);
      font-weight: 700;
    }
  }
  :deep(.v-field) {
    border-radius: 13px;
    --v-field-border-opacity: 1;
    &:not(.v-field--error) .v-field__outline { color: var(--line); }
    &.v-field--focused:not(.v-field--error) .v-field__outline { color: var(--brand); }
  }
  @container (max-width: 300px) {
    &__choices { grid-auto-flow: row; }
  }
  @media (max-width: 600px) {
    input, :deep(.v-field__input) { font-size: 16px; }
  }
}

.s-basket-product-inputs--modern-readonly {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 26px 30px;
  color: rgb(var(--v-theme-on-surface));
  font-family: inherit;
  font-size: 14px;
  line-height: 21px;

  .s-basket-product-inputs__field { min-width: 0; overflow-wrap: anywhere; }
  .s-basket-product-inputs__field--wide { grid-column: 1 / -1; }
  .s-basket-product-inputs__field--empty { display: none; }
  .s-basket-product-inputs__label {
    margin-block-end: 7px;
    color: rgba(var(--v-theme-on-surface), 0.66);
    font-size: 12px;
    line-height: 18px;
  }
  .s-basket-product-inputs__value {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 34px;
    padding-block-end: 8px;
    border-block-end: 1px solid var(--sd-modern-border, rgba(var(--v-theme-on-surface), 0.09));
    font-size: 14px;
    line-height: 21px;
  }
  .s-basket-product-inputs__missing { color: rgba(var(--v-theme-on-surface), 0.66); }
  .s-basket-product-inputs__copy { min-width: 0; padding: 0; border: 0; background: transparent; color: inherit; font: inherit; text-align: start; overflow-wrap: anywhere; cursor: pointer; }
  .s-basket-product-inputs__copy:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 3px; border-radius: 3px; }
  .s-basket-product-inputs__value bdi { min-width: 0; overflow-wrap: anywhere; }

  @media (max-width: 600px) {
    grid-template-columns: minmax(0, 1fr);
    gap: 22px;
    .s-basket-product-inputs__copy { min-height: 44px; }
  }
}
</style>
