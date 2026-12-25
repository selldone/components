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
  <!-- Files of a product: type, name, access and size, with one download action per file -->
  <div v-if="stopped">
    <s-shop-file-notice :paused="stopped" brief />
    <ul class="s--shop-product-files-list s--shop-product-files-list--paused">
      <li
        v-for="file in files"
        :key="file.id"
        class="s--shop-product-files-list__file"
      >
        <span class="s--shop-product-files-list__type">
          <s-shop-file-icon
            :name="isArchive(file) ? 'archive' : 'document'"
            :size="17"
          />
        </span>
        <strong :title="file.name">{{ file.name }}</strong>
        <bdi dir="ltr">{{ size(file) }}</bdi>
        <!-- A link that was made before the pause works until it expires -->
        <v-btn
          :aria-label="`${$t('global.actions.download')} ${file.name}`"
          :disabled="!file.download_link"
          icon
          variant="text"
          @click="download(file)"
        >
          <s-shop-file-icon :size="19" name="download" />
        </v-btn>
      </li>
    </ul>
  </div>

  <ul v-else class="s--shop-product-files-list">
    <li
      v-for="file in files"
      :key="file.id"
      :class="{ '-open': canDownload(file) }"
      class="s--shop-product-files-list__file"
      @click="download(file)"
    >
      <span class="s--shop-product-files-list__type">
        <img
          :src="FileHelper.GetFileExtensionImage(file.name)"
          alt=""
          height="24"
          width="24"
        />
      </span>
      <div class="s--shop-product-files-list__identity">
        <strong :title="file.name">{{ file.name }}</strong>
        <small>
          <template v-if="file.sample">
            {{ $t("global.commons.sample") }} ·
          </template>
          <bdi dir="ltr">{{ meta(file) }}</bdi>
        </small>
      </div>

      <!-- The link of a prepared file can be copied, for another device or a download manager -->
      <v-btn
        v-if="file.download_link"
        :color="copied_items.includes(file.id) ? 'green' : undefined"
        :icon="copied_items.includes(file.id) ? 'check' : 'link'"
        :title="$t('global.commons.download_link')"
        size="small"
        variant="text"
        @click.stop="
          copyToClipboard(file.download_link);
          copied_items.add(file.id);
        "
      />
      <v-btn
        v-if="canDownload(file)"
        :loading="busy_get_file === file"
        :title="$t('global.actions.download')"
        color="primary"
        icon="download"
        size="small"
        variant="tonal"
        @click.stop="download(file)"
      />
      <v-icon v-else :title="$t('global.commons.paid')" size="18">
        lock_outline
      </v-icon>
    </li>
  </ul>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";

import { ShopOptionsHelper } from "@selldone/core-js/helper/shop/ShopOptionsHelper";
import AuthMixin from "@selldone/components-vue/mixin/auth/AuthMixin.ts";
import {FileHelper} from "@selldone/core-js/utils";
import SShopFileIcon from "./SShopFileIcon.vue";
import SShopFileNotice from "./SShopFileNotice.vue";


export default {
  name: "SShopProductFilesList",
  mixins: [AuthMixin ],
  components: { SShopFileIcon, SShopFileNotice },

  props: {
    files: {
      required: true,
    },
    basket: {
      // For guest file purchase
      required: false,
    },

    purchased: {
      type: Boolean,
    },
    /** Set while the store's downloads are paused: `downloads_paused` of the order or of the membership. */
    paused: Object,
  },
  emits: ["paused"],

  computed: {
    FileHelper() {
      return FileHelper
    },
    stopped() {
      return this.refused || this.paused;
    },
  },
  watch: {},

  data: function () {
    return {
      files_show: false,
      busy_get_file: null,
      /** The pause that the server answered with to a download. */
      refused: null,

      copied_items: [],
    };
  },

  created() {},
  methods: {
    /** Open a prepared link, or ask the server for the buyer's link of this file. */
    download(file) {
      if (!this.canDownload(file)) return;
      if (file.download_link) window.open(file.download_link, "_blank");
      else this.getBuyerFileUrl(file);
    },

    /** Format and size of a file, such as "JPG · 198 KiB". */
    meta(file) {
      const extension = /\.([a-z0-9]{1,5})$/i.exec(file.name || "")?.[1];
      return [
        extension?.toUpperCase(),
        file.size == null ? null : this.numeralFormat(file.size, "0.[0] ib"),
      ]
        .filter(Boolean)
        .join(" · ");
    },

    /** Size of a file, such as "1.21 GB". */
    size(file) {
      return file.size == null
        ? ""
        : this.numeralFormat(file.size, "0.[00] ib").replace("iB", "B");
    },
    isArchive(file) {
      return /\.(zip|rar|7z|tar|t?gz|bz2|xz)$/i.test(file.name || "");
    },

    getBuyerFileUrl(file) {
      if (
        !this.USER() &&
        !ShopOptionsHelper.HasGuestCheckout(this.getShop()) /*🥶 Guest*/
      ) {
        return this.NeedLogin();
      }

      this.busy_get_file = file;

      axios
        .get(
          window.XAPI.GENERATE_DOWNLOAD_PRODUCT_FILE_TEMP_URL(
            this.shop_name,
            file.product_id,
            file.id,
          ),
          {
            params: {
              code: this.basket?.code /*🥶 Guest*/,

              /**
                   This property holds the signature from the URL query parameters.
                   The signature is a cryptographic hash that ensures the integrity and authenticity
                   of the URL, preventing tampering. It's typically generated by shop staff when creating
                   secure, time-limited URLs to display order details.
                   */

              signature: this.$route.query.signature,
              /**
                   This property holds the timestamp from the URL query parameters.
                   The timestamp indicates when the URL was created and is used to ensure the URL's validity
                   within a specific time frame. Like the signature, this is also generated by shop staff
                   when creating secure URLs to display order details.
                   */
              timestamp: this.$route.query.timestamp,

              basket_id: this.basket?.id,
            },
          },
        )
        .then(({ data }) => {
          if (!data.error) {
            let link = document.createElement("a");
            link.download = name;
            link.href = data.url;
            link.click();

            // Add link to file:
            file.download_link = data.url;
          } else if (data.code === 21043 /*Downloads are paused*/) {
            this.refused = { resumes_at: data.resumes_at };
            this.$emit("paused", this.refused);
          } else {
            NotificationService.showErrorAlert(null, data.error_msg);
          }
        })
        .catch((error) => {
          NotificationService.showLaravelError(error);
        })
        .finally(() => {
          this.busy_get_file = null;
        });
    },
    canDownload(file) {
      return this.purchased || file.sample;
    },
  },
};
</script>

<style lang="scss" scoped>
.s--shop-product-files-list {
  margin: 0;
  padding: 0;
  list-style: none;
  text-align: start;

  &__file {
    display: flex;
    align-items: center;
    gap: 12px;
    padding-block: 10px;

    & + & {
      border-block-start: 1px solid rgba(var(--v-theme-on-surface), 0.1);
    }
    &.-open {
      cursor: pointer;
    }
    // A file the visitor cannot get yet stays listed, quieter.
    &:not(.-open) {
      opacity: 0.6;
    }
  }
  &__type {
    display: grid;
    flex: none;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 10px;
    background-color: rgba(var(--v-theme-on-surface), 0.045);
  }
  // While downloads are paused: smaller tiles, the size at the end.
  &--paused {
    margin-block-start: 8px;

    .s--shop-product-files-list__file {
      min-height: 52px;
      padding-block: 0;
      opacity: 1;
    }
    .s--shop-product-files-list__type {
      width: 32px;
      height: 32px;
      border-radius: 9px;
      color: rgba(var(--v-theme-on-surface), 0.62);
    }
    strong {
      flex: 1 1 0;
      min-width: 0;
      overflow: hidden;
      font-size: 14px;
      line-height: 22px;
      font-weight: 500;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
    bdi {
      font-size: 13px;
      line-height: 20px;
      color: rgba(var(--v-theme-on-surface), 0.62);
      font-variant-numeric: tabular-nums;
    }
    .v-btn {
      flex: none;
      width: 44px;
      height: 44px;
      border-radius: 12px;

      &--disabled {
        opacity: 1;
        color: rgba(var(--v-theme-on-surface), 0.3);
      }
    }
  }
  &__identity {
    display: grid;
    flex: 1 1 0;
    min-width: 0;

    strong {
      overflow: hidden;
      font-size: 14px;
      line-height: 22px;
      font-weight: 600;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
    small {
      font-size: 13px;
      line-height: 20px;
      color: rgba(var(--v-theme-on-surface), 0.62);
    }
  }
}
</style>
