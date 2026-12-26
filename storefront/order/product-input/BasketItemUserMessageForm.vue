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
  <v-sheet
    v-if="show_inputs"
    :class="{
      'pointer-pointer': !show,
      'hover-bg': !readonly && !forceShow && !serviceForm,
      'service-answers': serviceForm,
      'is-show': show,
      'basket-item-user-message-form--modern-readonly': modern && readonly && forceShow,
      'py-3 px-2': !serviceForm && !(modern && readonly && forceShow),
    }"
    :color="color"
    class="position-relative text-start"
    style="border-radius: 12px"
  >
    <button
      v-if="serviceForm && !forceShow"
      type="button"
      class="service-answers__heading"
      :aria-expanded="show"
      @click.stop="show = !show"
    >
      <strong>{{ $t("global.commons.details") }}</strong>
      <span v-if="inputs_length"><bdi>{{ answered }} / {{ inputs_length }}</bdi></span>
      <v-icon size="20" aria-hidden="true">{{ show ? 'expand_less' : 'expand_more' }}</v-icon>
    </button>
    <template v-else-if="!forceShow">
      <div class="pointer-pointer" @click.stop="show = !show">
        <p class="small m-0 not-selectable">
          {{ $t("global.basket_item_message.title") }}
          <v-progress-linear
            v-if="has_fields"
            :model-value="fill_percent"
            color="#000"
            rounded
            striped
            style="max-width: 166px"
          ></v-progress-linear>
        </p>

        <div
          v-if="show"
          class="mb-3 me-5 mt-3 fadeIn typo-body"
          v-html="convertToHtml(product.message)"
        ></div>
      </div>

      <v-icon :class="{ 'fa-rotate-180': show }" class="absolute-top-end"
        >keyboard_arrow_down
      </v-icon>
    </template>

    <div
      v-if="(forceShow || (serviceForm && show)) && product.message"
      :class="serviceForm ? 'service-answers__instructions' : modern && readonly ? 'basket-item-user-message-form__instructions' : 'mb-3 me-5 typo-body'"
      v-html="convertToHtml(product.message)"
    ></div>

    <v-expand-transition>
      <div v-if="show || serviceForm" v-show="show">
        <s-basket-product-inputs
          ref="form"
          v-model="message"
          v-model:files="files"
          :is-admin="isAdmin"
          :service-form="serviceForm"
          :disabled="serviceForm && (preparing || busy)"
          :file-rules="fileRules"
          :modern="modern"
          :product="product"
          :readonly="readonly"
          :uploadedFiles="uploaded_files"
          :class="serviceForm || (modern && readonly && forceShow) ? undefined : 'max-w-640 mx-auto py-5'"
          @onDeleteFile="onDeleteFile"
        ></s-basket-product-inputs>
      </div>
    </v-expand-transition>

    <button
      v-if="serviceForm && show && has_fields && corresponding_basket_item && !preparing"
      type="button"
      class="service-answers__save"
      :disabled="busy || !!invalidFileKey"
      :aria-busy="busy"
      @click.stop="saveBasketItemMessage(product.id, variantId)"
    >
      {{ $t(busy ? "global.commons.please_wait" : "global.actions.save_changes") }}
    </button>
    <div v-else-if="!serviceForm && !(modern && readonly && forceShow)" class="widget-buttons">
      <v-btn
        v-if="show && !readonly && has_fields"
        :loading="busy"
        color="#000"
        size="x-large"
        @click="saveBasketItemMessage(product.id, variantId)"
      >
        <v-icon start>save</v-icon>

        {{ $t("global.basket_item_message.save_actions") }}
      </v-btn>
    </div>
  </v-sheet>
  <div v-else-if="show_inputs_preview" class="text-start">
    <p
      v-if="product.message"
      class="typo-body m-0"
      v-html="convertToHtml(product.message)"
    ></p>
    <div class="text-muted mb-3">
      {{ $t("global.basket_item_message.product_inputs_preview_message") }}
    </div>

    <ul class="border-between-vertical">
      <li
        v-for="input in product.inputs"
        :key="input.name"
        class="py-1"
        v-html="convertToHtml(input.title)"
      ></li>
    </ul>
  </div>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

import SBasketProductInputs from "./SBasketProductInputs.vue";
import {
  FORM_BUILDER_TAGS,
  SmartConvertTextToHtml,
} from "@selldone/core-js/helper/html/HtmlHelper";


export default {
  name: "BasketItemUserMessageForm",
  mixins: [],
  components: { SBasketProductInputs },
  props: {
    product: {
      require: true,
    },
    variantId: {
      require: false,
    },
    basketItemId: Number,
    vendorProductId: Number,
    serviceDraft: Boolean,
    basket: {
      require: true,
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
    forceShow: {
      default: false,
      type: Boolean,
    },
    color: {},
  },
  data: () => ({
    message: {},
    show: false,
    busy: false,
    preparing: false,
    files: [],
    invalidate: 0,
  }),

  computed: {
    serviceForm() {
      return this.product.type === "SERVICE" && !!this.product.inputs?.length && !this.readonly && !this.isAdmin;
    },
    fileRules() {
      if (!this.serviceForm) return {};
      const rules = Object.create(null);
      for (const field of this.product.inputs) {
        if (field.type !== "file") continue;
        const types = new Set<string>((Array.isArray(field.types) ? field.types : [])
          .map((type) => String(type).trim().toLowerCase().replace(/^\*?\./, "")).filter(Boolean));
        if (types.has("*") || types.has("*/*")) types.clear();
        if (types.has("jpg") || types.has("jpeg")) types.add("jpg").add("jpeg");
        const hasMime = [...types].some((type) => type.includes("/"));
        const accept = [...types].map((type) => type.includes("/") ? type : "." + type).join(",");
        const sizeHint = this.$t("global.commons.file_max_size") + " 20 MB";
        const typeHint = accept && this.$t("global.form_builder.file_type_input") + " " + accept;
        const files = [this.files[field.name]].flat().filter(Boolean);
        const tooLarge = files.some((file) => file.size > 20 * 1024 * 1024);
        const wrongType = types.size && files.some((file) => {
          if (file.name.includes(".") && types.has(file.name.split(".").pop().toLowerCase())) return false;
          if (!hasMime) return true;
          // Browsers may omit the type. The upload endpoint verifies the content.
          const mime = file.type?.toLowerCase();
          return mime && !types.has(mime) && !types.has(mime.split("/")[0] + "/*");
        });
        rules[field.name] = {
          accept: accept || undefined,
          hint: [sizeHint, typeHint].filter(Boolean).join(" · "),
          error: tooLarge ? sizeHint : wrongType ? typeHint : undefined,
        };
      }
      return rules;
    },
    invalidFileKey() {
      return Object.keys(this.fileRules).find((key) => this.fileRules[key].error);
    },
    answered() {
      return this.product.inputs.filter((input) => {
        if (input.type === "note") return false;
        if (input.type === "file") {
          return [this.files[input.name]].flat().some(Boolean) ||
            this.uploaded_files.some((file) => file.key === input.name);
        }
        const answer = this.message[input.name];
        return Array.isArray(answer) ? answer.length : String(answer ?? "").trim();
      }).length;
    },
    inputs_length() {
      // Just editable fields
      return this.product.inputs?.filter((i) =>
        ["text", "select", "switch", "file", null].includes(i.type ?? null),
      ).length;
    },

    has_fields() {
      return this.product.inputs && this.inputs_length;
    },
    show_inputs_preview() {
      return this.has_fields;
    },
    corresponding_basket_item() {
      return this.matchingItem(this.basket);
    },
    savedMessage() {
      return this.corresponding_basket_item?.message;
    },
    lineIdentity() {
      const item = this.corresponding_basket_item;
      if (!this.serviceForm || !item) return item?.id;
      return [this.basket.id, item.id, item.product_id, item.variant_id, item.vendor_product_id].join(":");
    },

    show_inputs() {
      return (
        ((this.serviceForm && this.serviceDraft) || this.corresponding_basket_item) &&
        (this.product.message ||
          this.inputs_length > 0 ||
          ((this.forceShow || this.serviceForm) &&
            this.product.inputs?.some((input) => input.type === "note")))
      );
    },

    fill_percent() {
      const i = this.invalidate;
      if (!this.show_inputs || !this.product.inputs || !this.inputs_length)
        return 0;
      if (this.serviceForm) return 100 * this.answered / this.inputs_length;
      let out = 0;
      const x = 100 / this.inputs_length;
      this.product.inputs.forEach((item) => {
        out +=
          this.message[item.name] || this.isBoolean(this.message[item.name])
            ? x
            : 0;
        out += this.uploaded_files.some((f) => f.key === item.name) ? x : 0;
      });

      return out;
    },

    uploaded_files() {
      return this.corresponding_basket_item?.files || [];
    },
  },

  watch: {
    savedMessage(saved, previous) {
      if (this.preparing) return;
      if (!this.serviceForm) {
        this.message = { ...saved };
        return;
      }
      // Product, drawer and checkout share a line. Merge a sibling's save
      // without replacing fields the buyer is still editing in this form.
      if (JSON.stringify(saved) === JSON.stringify(previous)) return;
      const edits = this.product.inputs.filter(({ name, default: initial }) => {
        if (!Object.hasOwn(this.message, name)) return false;
        const before = previous?.[name] === undefined ? initial : previous[name];
        return JSON.stringify(this.message[name]) !== JSON.stringify(before);
      });
      this.message = {
        ...saved,
        ...Object.fromEntries(edits.map(({ name }) => [name, this.message[name]])),
      };
    },
    lineIdentity() {
      if (this.preparing) return;
      this.message = { ...this.savedMessage };
      if (this.serviceForm) this.files = {};
      this.show = this.fill_percent < 95 || this.forceShow;
    },
  },
  methods: {
    matchingItem(basket) {
      const matching = basket?.items?.filter(
        (item) =>
          item.product_id === this.product.id &&
          (item.variant_id ?? null) === (this.variantId ?? null) &&
          (this.basketItemId == null || item.id === this.basketItemId) &&
          (!this.serviceDraft || (item.vendor_product_id ?? null) === (this.vendorProductId ?? null)),
      );
      return matching?.length === 1 ? matching[0] : null;
    },

    prepareForAdd() {
      if (this.preparing || this.busy) return false;
      if (!this.serviceForm || !this.serviceDraft || this.corresponding_basket_item) return;
      if (this.invalidFileKey) {
        this.show = true;
        this.$nextTick(() => this.$refs.form?.$el.querySelector(".v-input--error input")?.focus());
        return false;
      }
      if (!this.answered) return;

      const shopId = this.getShop().id;
      const buyerId = this.USER()?.id;
      const basketId = this.basket?.id;
      const productId = this.product.id;
      const { variantId, vendorProductId } = this;
      this.preparing = true;
      let finished = false;
      return async (basket) => {
        // A stock correction can invoke both callbacks for a single add.
        if (finished) return false;
        finished = true;
        await this.$nextTick();
        if (!this.preparing) return false;
        this.preparing = false;
        if (!basket) return false;

        // Only the newly added, unfilled line in the same cart can receive
        // these answers. Never infer a different vendor from a fallback offer.
        const item = this.matchingItem(basket);
        const current = this.corresponding_basket_item;
        const sameBuyer = this.USER()?.id === buyerId && this.getShop().id === shopId;
        const sameOffer = this.product.id === productId && this.variantId === variantId &&
          this.vendorProductId === vendorProductId;
        const sameCart = basket.id && basket.type === "SERVICE" && this.basket?.id === basket.id &&
          (basketId == null || basket.id === basketId) && (basket.shop_id == null || basket.shop_id === shopId);
        const emptyLine = item?.id && current?.id === item.id && [item, current].every(
          (line) => !Object.keys(line.message ?? {}).length && !line.files?.length,
        );
        if (!this.serviceForm || !this.serviceDraft || !sameBuyer || !sameOffer || !sameCart || !emptyLine) {
          if (!sameBuyer || !sameOffer || !sameCart || current) {
            this.message = { ...current?.message };
            this.files = {};
          }
          this.show = true;
          NotificationService.showErrorAlert(this.$t("global.commons.details"), this.$t("global.actions.refresh"));
          return false;
        }
        return this.saveBasketItemMessage(productId, variantId);
      };
    },

    saveBasketItemMessage(product_id, variant_id) {
      const item = this.corresponding_basket_item;
      if (!item || this.busy || this.preparing || this.invalidFileKey) return false;
      const { serviceForm } = this;
      const basketId = this.basket.id;
      const vendorProductId = item.vendor_product_id;
      this.busy = true;

      const formData = new FormData();

      formData.append("basket_id", basketId);
      formData.append("basket_item_id", String(item.id));
      if (serviceForm && vendorProductId)
        formData.append("vendor_product_id", String(vendorProductId));
      if (variant_id) {
        formData.append("variant_id", variant_id);
      }
      if (this.message) {
        const json = JSON.stringify(this.message);
        formData.append("message", json);
      }

      for (const [key, value] of Object.entries(this.files ?? {})) {
        if (!value) continue;
        const files = Array.isArray(value) ? value : [value];
        const multiple = serviceForm && this.product.inputs.some(
          (field) => field.type === "file" && field.name === key && field.multiple,
        );
        if (multiple) {
          for (const file of files) formData.append("files-" + key + "[]", file);
        } else if (files[0]) {
          formData.append("files-" + key, files[0]);
        }
      }

      return axios
        .post(
          window.XAPI.POST_BASKET_ITEM_MESSAGE(this.getShop().name, product_id),
          formData,
          {
            headers: {
              "Content-Type": "multipart/form-data",
            },
          },
        )
        .then(({ data }) => {
          if (!data.error) {
            if (serviceForm) {
              const current = this.corresponding_basket_item;
              if (!this.busy || !this.serviceForm || this.basket?.id !== basketId ||
                !current || current.id !== item.id || data.item?.id !== item.id ||
                current.vendor_product_id !== vendorProductId) return false;
              current.message = data.item.message;
              current.files = data.item.files ?? [];
              this.message = { ...current.message };
              this.files = {};
              this.show = this.fill_percent < 100 || this.forceShow;
              NotificationService.showSuccessAlert(null, this.$t("global.basket_item_message.notifications.success"));
              return true;
            }
            const basket_item = this.basket.items.find(
              (item) => item.id === data.item.id,
            );
            if (!basket_item)
              this.AddOrUpdateItemByID(this.basket.items, data.item);
            else {
              basket_item.message = data.item.message;

              // Force update:
              this.uploaded_files.splice(0, this.uploaded_files.length);
              this.uploaded_files.push(...data.item.files);

              this.files = []; // Reset file inputs!

              this.$forceUpdate();
              if (this.$refs.form) this.$refs.form.$forceUpdate();
            }

            this.invalidate = Math.random(); // Force invalidate completed percent!

            NotificationService.showSuccessAlert(
              null,
              this.$t("global.basket_item_message.notifications.success"),
            );
          } else {
            NotificationService.showErrorAlert(null, data.error_msg);
            return false;
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
          return false;
        })
        .finally(() => {
          this.busy = false;
          if (!serviceForm) this.show = this.fill_percent < 95 || this.forceShow;
        });
    },

    onDeleteFile({ item_id, file_id }) {
      let basket_item = this.basket.items.find((item) => item.id === item_id);
      this.DeleteItemByID(basket_item.files, file_id);
      this.$forceUpdate();
      this.invalidate = Math.random(); // Force invalidate completed percent!
    },

    convertToHtml(message) {
      return SmartConvertTextToHtml(message, false, false, FORM_BUILDER_TAGS);
    },
  },

  beforeUnmount() {
    this.preparing = false;
    this.busy = false;
  },

  created() {
    // Find current basket item:
    if (this.corresponding_basket_item)
      this.message = Object.assign({}, this.corresponding_basket_item.message);
    // After save in server update basket item user message!
    else this.message = {};

    this.show = this.fill_percent < 95 || this.forceShow;
  },
};
</script>

<style lang="scss" scoped>
.service-answers {
  --paper: rgb(var(--v-theme-surface));
  --ink: light-dark(#192631, #f2f5f8);
  --sub: light-dark(#566570, #b4c0c9);
  --line: light-dark(#ced6db, #535e67);
  --brand: light-dark(#00705e, #6addbd);
  --tone: color-mix(in srgb, var(--brand) 8%, var(--paper));
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
  margin-block: 14px;
  color: var(--ink);
  font-size: 14px;
  line-height: 1.65;
  overflow-wrap: anywhere;
  button {
    display: flex;
    align-items: center;
    min-height: 44px;
    gap: 9px;
    border-radius: 13px;
    &:focus-visible { outline: 2px solid var(--brand); outline-offset: 3px; }
  }
  &__heading {
    text-align: start;
    font-size: 15px;
    strong { flex: 1; font-weight: 680; }
    span {
      padding: 3px 11px;
      border-radius: 20px;
      background: var(--tone);
      color: var(--brand);
      font-size: 12.5px;
      font-variant-numeric: tabular-nums;
    }
  }
  &__instructions { color: var(--sub); }
  &__save {
    justify-self: end;
    padding: 8px 18px;
    background: var(--brand);
    color: light-dark(#fff, #102622);
    font-weight: 600;
    &:disabled { opacity: .6; cursor: not-allowed; }
  }
}

.basket-item-user-message-form--modern-readonly {
  font-family: inherit;
  font-size: 14px;
  line-height: 21px;

  .basket-item-user-message-form__instructions {
    margin-block-end: 22px;
    overflow-wrap: anywhere;
  }
}

.hover-bg {
  border: #000 solid 2px !important;
  transition: box-shadow 0.5s;

  /*  &:not(.is-show){
    border: #00796b solid 2px !important;
  }*/
  //background: #00796b !important;
  &:hover {
    // background: #005c4f !important;
    box-shadow: 0px 10px 50px 0px rgba(0, 0, 0, 0.2) !important;
    z-index: 2;
  }
}
</style>
