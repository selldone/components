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
  <!-- Return request of one ordered item: first how many and why, then optional photo, video or voice -->
  <s-order-dialog
    :model-value="modelValue"
    :title="$t('return_request.title')"
    icon="undo"
    persistent
    @update:model-value="(value) => $emit('update:modelValue', value)"
  >
    <template #status>{{ step }} / 2</template>

    <div class="s-order-return__item s-order-inset">
      <v-avatar rounded="lg" size="44">
        <v-img :src="getProductImage(basketItem.product_id)" alt="" cover />
      </v-avatar>
      <div>
        <strong>{{ basketItem.product.title }}</strong>
        <variant-item-view-micro
          v-if="basketItem.variant"
          :product-variant="basketItem.variant"
        />
        <span class="s-order-muted">
          P{{ basketItem.product_id }}
          <template v-if="basketItem.variant_id">
            / SVP{{ basketItem.variant_id }}
          </template>
        </span>
      </div>
    </div>

    <div v-if="step === 1" class="s-order-return__fields">
      <u-number-input
        v-model="count"
        :label="$t('return_request.count_input')"
        :max="basketItem.count"
        :messages="$t('return_request.count_input_message')"
        :min="1"
        rounded="lg"
        variant="outlined"
      />

      <v-select
        v-model="reason"
        :item-title="(item) => $t(item.title)"
        :items="items"
        :label="$t('return_request.reason_input')"
        :messages="$t('return_request.reason_input_message')"
        item-value="value"
        rounded="lg"
        variant="outlined"
      />

      <v-textarea
        v-model="note"
        :hint="$t('return_request.note_input_hint')"
        :label="$t('return_request.note_input')"
        :messages="$t('return_request.note_input_message')"
        :rows="3"
        rounded="lg"
        variant="outlined"
      />
    </div>

    <div v-else class="s-order-return__media">
      <p class="s-order-muted">{{ $t("return_request.media_message") }}</p>

      <v-img
        v-if="imagePath"
        :height="48"
        :src="imagePath"
        :width="48"
        class="ma-auto"
      />
      <file-pond
        ref="pond_profile"
        :label-idle="`<i class='fas fa-image'></i>  Image`"
        :max-files="1"
        :server="serverOptionsImage"
        accepted-file-types="image/jpeg, image/png"
        allow-multiple="false"
        check-validity="true"
        credits="false"
        maxFileSize="1MB"
        name="photo"
        @processfile="handleProcessFileImage"
      />

      <v-img
        v-if="videoPath"
        :height="48"
        :src="require('../../../assets/icons/film.svg')"
        :width="48"
        class="ma-auto"
      />
      <file-pond
        ref="pond_profile"
        :label-idle="`<i class='fas fa-video'></i> ${$t('return_request.video')}`"
        :max-files="1"
        :server="serverOptionsVideo"
        accepted-file-types="mp4,avi,mov,mpg"
        allow-multiple="false"
        check-validity="true"
        credits="false"
        maxFileSize="10MB"
        name="photo"
        @processfile="handleProcessFileVideo"
      />

      <v-img
        v-if="voicePath"
        :height="48"
        :src="require('../../../assets/icons/voice.svg')"
        :width="48"
        class="ma-auto"
      />
      <file-pond
        ref="pond_profile"
        :label-idle="`<i class='fas fa-microphone'></i>  ${$t(
          'return_request.voice',
        )}`"
        :max-files="1"
        :server="serverOptionsVoice"
        accepted-file-types="mp3,wav"
        allow-multiple="false"
        check-validity="true"
        credits="false"
        maxFileSize="5MB"
        name="photo"
        @processfile="handleProcessFileVoice"
      />
    </div>

    <template #actions>
      <v-btn
        v-if="step === 2"
        :prepend-icon="$t('icons.chevron_back')"
        class="s-order-btn me-auto"
        variant="text"
        @click="step = 1"
      >
        {{ $t("global.actions.back") }}
      </v-btn>

      <v-btn
        v-if="step === 1"
        class="s-order-btn"
        variant="text"
        @click="$emit('update:modelValue', false)"
      >
        {{ $t("global.actions.close") }}
      </v-btn>
      <v-btn
        v-if="step === 1"
        :loading="busy"
        class="s-order-btn"
        color="primary"
        variant="flat"
        @click="addReturnItemRequest()"
      >
        {{ $t("return_request.add_action") }}
      </v-btn>
      <v-btn
        v-else
        class="s-order-btn"
        color="primary"
        prepend-icon="check"
        variant="flat"
        @click="$emit('update:modelValue', false)"
      >
        {{ $t("global.actions.done") }}
      </v-btn>
    </template>
  </s-order-dialog>
</template>

<script lang="ts">
import VariantItemViewMicro from "../../../storefront/product/variant/VariantItemViewMicro.vue";
import UNumberInput from "../../../ui/number/input/UNumberInput.vue";
import { BasketItemReturn } from "@selldone/core-js";
import SOrderDialog from "../card/SOrderDialog.vue";
import FilePondLoader from "@selldone/components-vue/plugins/filepond/FilePondLoader.ts";
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";


export default {
  name: "SShopBasketItemReturnForm",
  mixins: [],
  components: {
    FilePond: FilePondLoader.loadFilePondComponent(),

    SOrderDialog,
    UNumberInput,
    VariantItemViewMicro,
  },

  props: {
    modelValue: Boolean,
    basketItem: {},
  },
  emits: ["update:modelValue"],

  data: function () {
    return {
      step: 1,

      profile_pic: null,

      note: "",
      count: 1,

      busy: false,

      reason: null,

      items: BasketItemReturn.Reason.physical,
    };
  },
  computed: {
    imagePath() {
      if (
        this.basketItem &&
        this.basketItem.return_request &&
        this.basketItem.return_request.image
      )
        return this.getShopFileTempPath(this.basketItem.return_request.image);
      return null;
    },

    videoPath() {
      if (
        this.basketItem &&
        this.basketItem.return_request &&
        this.basketItem.return_request.video
      )
        return this.getShopFileTempPath(this.basketItem.return_request.video);
      return null;
    },
    voicePath() {
      if (
        this.basketItem &&
        this.basketItem.return_request &&
        this.basketItem.return_request.voice
      )
        return this.getShopFileTempPath(this.basketItem.return_request.voice);
      return null;
    },

    serverOptionsImage() {
      return {
        url: window.XAPI.POST_UPLOAD_RETURN_REQUEST_FILE(
          this.shop_name,
          this.$route.params.basket_id,
          this.basketItem.id,
          "image",
        ),
        process: {
          url: "",
          headers: {
            Authorization: "Bearer " + window.$cookies.get("access_token"),
          },
        },

        revert: {
          url: "",
          headers: {
            Authorization: "Bearer " + window.$cookies.get("access_token"),
          },
        },
      };
    },
    serverOptionsVideo() {
      return {
        url: window.XAPI.POST_UPLOAD_RETURN_REQUEST_FILE(
          this.shop_name,
          this.$route.params.basket_id,
          this.basketItem.id,
          "video",
        ),
        process: {
          url: "",
          headers: {
            Authorization: "Bearer " + window.$cookies.get("access_token"),
          },
        },

        revert: {
          url: "",
          headers: {
            Authorization: "Bearer " + window.$cookies.get("access_token"),
          },
        },
      };
    },

    serverOptionsVoice() {
      return {
        url: window.XAPI.POST_UPLOAD_RETURN_REQUEST_FILE(
          this.shop_name,
          this.$route.params.basket_id,
          this.basketItem.id,
          "voice",
        ),
        process: {
          url: "",
          headers: {
            Authorization: "Bearer " + window.$cookies.get("access_token"),
          },
        },

        revert: {
          url: "",
          headers: {
            Authorization: "Bearer " + window.$cookies.get("access_token"),
          },
        },
      };
    },
  },

  watch: {
    basketItem(val) {
      this.load_default();
    },
  },
  created() {
    this.load_default();
  },

  methods: {
    getShopFileTempPath(file_name: string) {
      return window.CDN.GET_SHOP_TEMP_FILE_PATH(file_name);
    },

    load_default() {
      this.step = 1;

      if (!this.basketItem || !this.basketItem.return_request) {
        this.note = "";
        this.count = 1;
        this.reason = null;
        return;
      }
      this.note = this.basketItem.return_request.note;
      this.count = this.basketItem.return_request.count;
      this.reason = this.basketItem.return_request.reason;
    },

    addReturnItemRequest() {
      const shop_name = this.shop_name;
      const basket_id = this.$route.params.basket_id;

      const item_id = this.basketItem.id;
      let t = this;
      this.busy = true;
      axios
        .post(
          window.XAPI.POST_BASKET_ITEM_RETURN_REQUEST(
            shop_name,
            basket_id,
            item_id,
          ),
          {
            reason: this.reason,
            count: this.count,
            note: this.note,
            /*image: this.image,
                                                            video: this.video,
                                                            voice: this.voice*/
          },
        )
        .then(({ data }) => {
          console.log(data);
          if (!data.error) {
            NotificationService.showSuccessAlert(
              null,
              this.$t("return_request.notifications.add_success"),
            );
            t.basketItem.return_request = data.return_request;
            t.step = 2;
          } else {
            NotificationService.showErrorAlert(null, data.error_msg);
          }
        })
        .catch((error) => {
          console.error(error);
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          t.busy = false;
        });
    },

    /* onNewImageUpload(path) {
      this.image = path;
    },*/

    handleProcessFileImage: function (error, file) {
      if (!error) {
        let response = JSON.parse(file.serverId);
        this.image = response.files.path;
        return true;
      }
    },

    handleProcessFileVideo: function (error, file) {
      if (!error) {
        let response = JSON.parse(file.serverId);
        this.video = response.files.path;
        return true;
      }
    },
    handleProcessFileVoice: function (error, file) {
      if (!error) {
        let response = JSON.parse(file.serverId);
        this.voice = response.files.path;
        return true;
      }
    },
  },
};
</script>

<style lang="scss">
// The dialog draws outside this component, so the form is styled by its own namespace.
.s-order-return {
  &__item {
    display: flex;
    align-items: center;
    gap: 12px;

    > div {
      display: grid;
      min-width: 0;
    }
  }
  &__fields,
  &__media {
    display: grid;
    gap: 8px;
    margin-block-start: 20px;
  }
}
</style>
