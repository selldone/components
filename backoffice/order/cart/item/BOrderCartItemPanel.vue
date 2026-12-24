<template>
  <div class="b-order-cart-item-panel">
    <div class="b-order-cart-item-panel__grid">
      <!-- ━━━━━━━━━━━━━━━━ Product links and IDs ━━━━━━━━━━━━━━━━ -->
      <div v-if="product_id" class="b-order-cart-item-panel__top">
        <span class="b-order-cart-item-panel__links">
          <a :href="public_link" target="_blank" rel="noopener noreferrer">
            {{ $t("process_center.modern.basket_product_page") }}<b-order-processing-icon name="external" :size="14" />
            <span class="d-sr-only">{{ $t("process_center.modern.basket_new_tab") }}</span>
          </a>
          <router-link
            :to="{ name: vendor ? 'Vendor_ProductDashboard' : 'BPageProductDashboard', params: { product_id } }"
            target="_blank"
            rel="noopener noreferrer"
          >
            {{ $t("process_center.modern." + (vendor ? "basket_product_vendor" : "basket_product_admin")) }}<b-order-processing-icon name="external" :size="14" />
            <span class="d-sr-only">{{ $t("process_center.modern.basket_new_tab") }}</span>
          </router-link>
        </span>
        <span class="b-order-cart-item-panel__ids">
          <b-order-cart-item-code v-if="sku || mpn" :label="$t('process_center.modern.basket_product_id')" :value="'P-' + product_id" />
          <b-order-cart-item-code v-if="variant?.id" :label="$t('process_center.modern.basket_variant_id')" :value="'V-' + variant.id" />
        </span>
      </div>

      <!-- ━━━━━━━━━━━━━━━━ What the customer chose ━━━━━━━━━━━━━━━━ -->
      <div class="b-order-cart-item-panel__side">
        <b-order-cart-item-booking v-if="schedule" :entry="schedule" :length="length" :linked="anchors.schedule" @schedule="goTo(SCHEDULE)" />

        <b-order-cart-item-block v-if="valuation.length" icon="sliders" :title="$t('process_center.modern.basket_pricing_form')">
          <b-order-cart-item-answers
            :rows="valuation"
            :effects="form && !form.changed ? form.effects : undefined"
            :currency="item.currency"
            @preview="(choice, event) => $emit('preview', choice, event)"
          />
          <p v-if="form?.changed" class="b-order-cart-item-panel__notice">
            <b-order-processing-icon name="info" :size="16" />{{ $t("process_center.modern.basket_form_changed") }}
          </p>
        </b-order-cart-item-block>

        <b-order-cart-item-size v-if="size" :size="size" :billed="Number(item.count)" :price="pricing ? Number(item.price) : undefined" :currency="item.currency" />

        <b-order-cart-item-block v-if="options.length" icon="palette" :title="$t('process_center.modern.basket_options')">
          <dl class="b-order-cart-item-panel__options">
            <div v-for="option in options" :key="option.key">
              <i v-if="option.key === 'color' && swatch(option.raw)" class="no-inv" :style="swatch(option.raw)" aria-hidden="true" />
              <u-variant-asset-image v-else-if="option.key !== 'color'" :value="option.raw" :size="36" />
              <span>
                <dt>{{ $t(option.label) }}</dt>
                <dd v-if="option.value"><bdi>{{ option.value }}</bdi></dd>
              </span>
            </div>
          </dl>
        </b-order-cart-item-block>

        <b-order-cart-item-block v-if="answers.length" icon="note" :title="$t('process_center.modern.basket_customer_form')">
          <b-order-cart-item-answers :rows="answers" :downloadable="!vendor" @download="download" />
        </b-order-cart-item-block>

        <b-order-cart-item-delivery v-if="codes?.rows.length" :codes="codes" :to="codes_page" :readonly="vendor" />

        <b-order-cart-item-block v-if="plan.length" icon="repeat" :title="$t('process_center.modern.basket_plan')">
          <b-order-cart-item-facts :rows="plan" />
        </b-order-cart-item-block>

        <b-order-cart-item-block v-if="quantity.length" icon="units" :title="$t('global.commons.quantity')">
          <template v-if="adjustable" #end>
            <button type="button" class="b-order-cart-item-panel__link" @click="$emit('adjust')">{{ $t("process_center.modern.quantity_adjust") }}</button>
          </template>
          <b-order-cart-item-facts :rows="quantity" />
        </b-order-cart-item-block>

        <b-order-cart-item-block v-if="request" icon="return" :title="$t('process_center.modern.basket_return')">
          <template v-if="return_page" #end>
            <router-link class="b-order-cart-item-panel__link" :to="return_page">
              {{ $t("process_center.modern.basket_return_review") }}<b-order-processing-icon name="arrow" :size="14" class="b-order-cart-item-panel__arrow" />
            </router-link>
          </template>
          <b-order-cart-item-facts :rows="request.facts" />
          <p v-if="request.note" class="b-order-cart-item-panel__quote"><bdi>{{ request.note }}</bdi></p>
          <ul v-if="request.media.length" class="b-order-cart-item-panel__media">
            <li v-for="media in request.media" :key="media.icon">
              <a :href="media.url" target="_blank" rel="noopener noreferrer">
                <span><b-order-processing-icon :name="media.icon" :size="20" /></span>{{ $t(media.label) }}
              </a>
            </li>
          </ul>
        </b-order-cart-item-block>

        <b-order-cart-item-block v-if="!terms_aside && terms.length" :icon="physical ? 'box' : 'info'" :title="terms_title">
          <b-order-cart-item-facts :rows="terms" />
        </b-order-cart-item-block>
      </div>

      <!-- ━━━━━━━━━━━━━━━━ Price and who supplies it ━━━━━━━━━━━━━━━━ -->
      <div class="b-order-cart-item-panel__side b-order-cart-item-panel__side--end">
        <b-order-cart-item-block v-if="receipt" :title="$t('process_center.modern.basket_price')">
          <b-order-cart-item-receipt :item="item" :product="product" :basket="basket" :vendor="vendor" :form="form" :size="size" :length="length" />
        </b-order-cart-item-block>

        <b-order-cart-item-block v-if="source" :title="$t(source.title)">
          <div class="b-order-cart-item-panel__source">
            <img v-if="source.icon" :src="source.icon" alt="" width="32" height="32" loading="lazy" />
            <span v-else><b-order-processing-icon :name="source.glyph" :size="18" /></span>
            <div>
              <bdi>{{ source.name }}</bdi>
              <small v-if="source.cost != null">{{ $t("process_center.modern.basket_vendor_cost") }} <u-price :amount="source.cost" :currency="item.currency" /></small>
            </div>
          </div>
          <button v-if="source.anchor && anchors.vendor" type="button" class="b-order-cart-item-panel__link" @click="goTo(source.anchor)">
            {{ $t("process_center.modern.basket_vendor_order") }}<b-order-processing-icon name="down" :size="14" />
          </button>
        </b-order-cart-item-block>

        <b-order-cart-item-block v-if="terms_aside && terms.length" :icon="physical ? 'box' : 'info'" :title="terms_title">
          <b-order-cart-item-facts :rows="terms" />
        </b-order-cart-item-block>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import type { PropType } from "vue";
import { BasketItemReturn } from "@selldone/core-js";
import { ProductType } from "@selldone/core-js/enums/product/ProductType.ts";
import { ServiceTypes } from "@selldone/core-js/enums/product/ServiceTypes";
import { BasketHelper } from "@selldone/core-js/helper/shop/BasketHelper";
import { ShopOptionsHelper } from "@selldone/core-js/helper/shop/ShopOptionsHelper";
import { ShopURLs } from "@selldone/core-js/helper/url/ShopURLs";
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import { parseServerTime } from "../../../../storefront/product/service/service-rental";
import UVariantAssetImage from "../../../../ui/variant/asset/image/UVariantAssetImage.vue";
import { serviceFormat } from "../../dashboard/service/service-order";
import BOrderProcessingIcon from "../../icon/BOrderProcessingIcon.vue";
import { customerForm, customSize, deliveryCodes, itemSchedule, listText, pricingForm, scheduleLength, sizeText, swatch, unitName } from "./basket-item";
import BOrderCartItemAnswers, { type AnswerRow } from "./BOrderCartItemAnswers.vue";
import BOrderCartItemBlock from "./BOrderCartItemBlock.vue";
import BOrderCartItemBooking from "./BOrderCartItemBooking.vue";
import BOrderCartItemCode from "./BOrderCartItemCode.vue";
import BOrderCartItemDelivery from "./BOrderCartItemDelivery.vue";
import BOrderCartItemFacts, { type Fact } from "./BOrderCartItemFacts.vue";
import type { ItemOption } from "./BOrderCartItemHeading.vue";
import BOrderCartItemReceipt from "./BOrderCartItemReceipt.vue";
import BOrderCartItemSize from "./BOrderCartItemSize.vue";

/** The id of the Service schedule card on the same page. */
const SCHEDULE = "order-service-schedule";
const RETURN_PAGES = {
  shop: {
    PHYSICAL: "BPageOrderPhysicalReturn",
    VIRTUAL: "BPageOrderVirtualReturn",
    FILE: "ShopProcessCenterFileOrderPage_ReturnRequest",
    SERVICE: "ShopProcessCenterServiceOrderPage_ReturnRequest",
    SUBSCRIPTION: "ShopProcessCenterSubscriptionOrderPage_ReturnRequest",
  },
  vendor: {
    PHYSICAL: "VendorProcessCenterPhysicalOrderPage_ReturnRequest",
    VIRTUAL: "VendorProcessCenterVirtualOrderPage_ReturnRequest",
    FILE: "VendorProcessCenterFileOrderPage_ReturnRequest",
    SERVICE: "VendorProcessCenterServiceOrderPage_ReturnRequest",
  },
  /** An order the shop fulfills for a reseller. */
  supplier: { PHYSICAL: "BPageOrderFulfillmentReturn" },
} as const;

/**
 * Everything recorded about one basket item. A block appears only when the item has its data:
 * the customer's choices at the start, price and sourcing at the end.
 */
export default {
  name: "BOrderCartItemPanel",
  components: {
    BOrderCartItemAnswers, BOrderCartItemBlock, BOrderCartItemBooking, BOrderCartItemCode, BOrderCartItemDelivery,
    BOrderCartItemFacts, BOrderCartItemReceipt, BOrderCartItemSize, BOrderProcessingIcon, UVariantAssetImage,
  },
  emits: ["preview", "adjust"],
  props: {
    item: { type: Object, required: true },
    /** The product and variant of this reader: a supplier sees their own, not the reseller's. */
    product: Object,
    variant: Object,
    shop: { type: Object, required: true },
    basket: { type: Object, required: true },
    view: { type: String as PropType<keyof typeof RETURN_PAGES>, required: true },
    sku: String,
    mpn: String,
    options: { type: Array as PropType<ItemOption[]>, required: true },
    /** Saved answers of the pricing form. */
    valuation: { type: Array as PropType<AnswerRow[]>, required: true },
    /** The quantity can still be changed. */
    adjustable: Boolean,
  },
  data: () => ({ SCHEDULE, anchors: { schedule: false, vendor: false } }),
  computed: {
    locale(): string {
      return this.getCurrentLanguage().full_locale;
    },
    vendor(): boolean {
      return this.view === "vendor";
    },
    pricing(): boolean {
      return this.view === "shop" && this.item.price != null;
    },
    receipt(): boolean {
      return this.pricing || (this.vendor && this.item.vendor_price != null);
    },
    physical(): boolean {
      // Point-of-sale, Hyper and supplier orders carry goods as well.
      return ![ProductType.VIRTUAL, ProductType.FILE, ProductType.SERVICE, ProductType.SUBSCRIPTION].some(({ code }) => code === this.basket.type);
    },
    product_id() {
      return this.product?.id ?? this.item.product_id;
    },
    public_link(): string {
      return ShopURLs.GetProductLink(this.shop, this.product_id);
    },

    // ━━━━━━━━━━━━━━━━━━━━━━ What the customer chose ━━━━━━━━━━━━━━━━━━━━━━

    schedule() {
      return itemSchedule(this.item, this.basket);
    },
    length(): string {
      return scheduleLength(this.schedule, (key, count) => this.$t(key, { count: this.$n(count) }, count));
    },
    form() {
      return this.pricing && this.valuation.length ? pricingForm(this.item, this.product, this.basket.reserved_at ?? this.basket.created_at) : null;
    },
    size() {
      return customSize(this.item, this.product);
    },
    answers(): AnswerRow[] {
      return customerForm(this.item, this.product).map(({ name, title, type, value, files }) => {
        const values = Array.isArray(value) ? listText(value.map(String), this.locale) : value;
        const yes = [true, "true"].includes(values) || (type === "switch" && [1, "1"].includes(values));
        const no = [false, "false"].includes(values) || (type === "switch" && [0, "0"].includes(values));
        const label = yes || no ? this.$t(yes ? "global.actions.yes" : "global.actions.no") : values;
        // The saved answer of a file question is the file itself.
        return { name, title, files, choices: label === null || files.length ? [] : [{ label: String(label) }] };
      });
    },
    codes() {
      return this.view === "supplier" ? null : deliveryCodes(this.item, this.product, this.basket);
    },
    codes_page() {
      return { name: this.vendor ? "VendorProcessCenterVirtualOrderPage_InputsOutputs" : "BPageOrderVirtualInput", params: this.$route.params };
    },
    plan(): Fact[] {
      const plan = this.item.subscription_price;
      if (!plan) return [];
      const t = (key: string, values = {}) => this.$t("process_center.modern.basket_" + key, values);
      const facts: Fact[] = [{ label: t("plan_name"), value: plan.title || this.$t("process_center.modern.subscription_unnamed_plan") }];
      if (this.pricing && plan.price != null && this.$te("process_center.modern.basket_plan_price." + plan.period))
        facts.push({ label: t("plan_billing"), value: t("plan_price." + plan.period, { price: serviceFormat(this.locale).money(plan.price, plan.currency) }) });
      if (this.pricing && plan.gateway_code) {
        // "stripe_usd" is the account of one currency.
        const gateway = String(plan.gateway_code).replace(/_[a-z]{3}$/i, "").replaceAll("_", " ");
        facts.push({ label: t("plan_gateway"), value: gateway.charAt(0).toUpperCase() + gateway.slice(1) });
      }
      if (plan.sku) facts.push({ label: t("plan_sku"), value: String(plan.sku), copy: true });
      if (plan.description) facts.push({ label: t("plan_about"), value: plan.description });
      return facts;
    },
    quantity(): Fact[] {
      const { count, count_adjustment } = this.item;
      if (!count_adjustment || this.view === "supplier") return [];
      const t = (key: string) => this.$t("process_center.modern.basket_" + key);
      const number = (value: number, options = {}) => [this.$n(value, options), this.product?.unit].filter(Boolean).join(" ");
      return [
        { label: t("ordered"), value: number(Number(count)) },
        { label: t("adjusted"), value: number(Number(count_adjustment), { signDisplay: "always" }) },
        { label: t("to_send"), value: number(Number(count) + Number(count_adjustment)) },
      ];
    },
    request() {
      const request = this.item.return_request;
      if (!request) return null;
      const t = (key: string, values = {}) => this.$t("process_center.modern.basket_" + key, values);
      const facts: Fact[] = [
        {
          label: this.$t("global.commons.state"),
          value: this.$t(BasketItemReturn.States[request.state]?.name ?? "global.return_request_state.pending"),
          tone: ({ Accepted: "success", Rejected: "error" } as const)[request.state] ?? "warning",
        },
        { label: this.$t("global.commons.quantity"), value: t("of", { count: this.$n(request.count), total: this.$n(Number(this.item.count)) }) },
      ];
      const reason = BasketItemReturn.Reason.physical.find(({ value }) => value === request.reason);
      if (reason) facts.push({ label: t("return_reason"), value: this.$t(reason.title) });
      const requested = parseServerTime(request.created_at);
      if (requested) facts.push({ label: t("return_date"), value: new Intl.DateTimeFormat(this.locale, { dateStyle: "medium" }).format(requested) });
      const media = [
        { icon: "image", label: "process_center.modern.basket_return_photo", file: request.image },
        { icon: "play", label: "process_center.modern.basket_return_video", file: request.video },
        { icon: "chat", label: "process_center.modern.basket_return_voice", file: request.voice },
      ];
      return {
        facts,
        note: request.note,
        media: media.filter(({ file }) => file).map(({ file, ...rest }) => ({ ...rest, url: window.CDN.GET_SHOP_TEMP_FILE_PATH(file) })),
      };
    },
    return_page() {
      const type = this.view === "supplier" ? "PHYSICAL" : this.basket.type;
      const name = RETURN_PAGES[this.view][type];
      return name ? { name, params: this.$route.params, query: { return_id: this.item.return_request.id } } : null;
    },

    // ━━━━━━━━━━━━━━━━━━━━━━ Sourcing and terms ━━━━━━━━━━━━━━━━━━━━━━

    source() {
      if (this.view !== "shop") return null;
      const vendor_order = this.item.vendor_id && this.basket.vendor_orders?.find((order) => order.vendor_id === this.item.vendor_id);
      if (vendor_order?.vendor) {
        const { icon, name } = vendor_order.vendor;
        return {
          title: "global.commons.vendor", glyph: "vendor", name, cost: this.item.vendor_price,
          icon: icon ? this.getShopImagePath(icon, 64) : null,
          anchor: "order-vendor-" + vendor_order.id,
        };
      }
      const connect_id = this.item.connect_id ?? this.product?.connect_id;
      if (!connect_id) return null;
      const connect = this.basket.connect_orders?.find((order) => order.connect_id === connect_id)?.connect;
      return { title: "process_center.modern.basket_connected_service", glyph: "connect", name: connect?.name ?? "Connect OS", icon: connect?.icon ? this.getShopImagePath(connect.icon, 96) : window.CDN.GET_CONNECT_ICON(connect_id) };
    },
    terms_title(): string {
      return this.$t("process_center.modern." + (this.physical ? "basket_packing" : "basket_terms"));
    },
    /** A long form or a code table takes the start side, so the terms go under the price. A service keeps one order. */
    terms_aside(): boolean {
      if (this.basket.type === ProductType.SERVICE.code) return false;
      return this.view !== "shop" || !!this.valuation.length || !!this.answers.length || !!this.codes?.rows.length;
    },
    terms(): Fact[] {
      const { product, variant, item } = this;
      if (!product) return [];
      const t = (key: string, values = {}, plural = 1) => this.$t("process_center.modern.basket_" + key, values, plural);
      const facts: Fact[] = [];
      const add = (label: string, value: string) => facts.push({ label, value });

      if (this.physical) {
        const parcel = { ...item, product, variant };
        const weight = Number(BasketHelper.GetBasketItemWeight(parcel, false));
        const sides = BasketHelper.GetBasketItemSize(parcel, false).map(Number).filter((side) => side > 0);
        const lead = [variant?.lead, product.lead].map(Number).find((hours) => hours > 0);
        if (weight > 0) {
          const text = `${this.$n(weight)} ${unitName(ShopOptionsHelper.GetMassUnit(this.shop), this.locale)}`;
          add(this.$t("global.commons.weight"), item.count > 1 && !this.size ? t("each", { value: text }) : text);
        }
        if (sides.length) add(this.$t("global.commons.size"), sizeText(sides, unitName(ShopOptionsHelper.GetSizeUnit(this.shop), this.locale)));
        if (lead) {
          const days = lead >= 24;
          add(t("ready_in"), new Intl.NumberFormat(this.locale, { style: "unit", unit: days ? "day" : "hour", unitDisplay: "long", maximumFractionDigits: 1 }).format(days ? lead / 24 : lead));
        }
      }
      const service = product.outputs?.type;
      if (ServiceTypes[service]) add(t("service_type"), this.$t(ServiceTypes[service].title));
      if (product.original) add(this.$t("global.commons.condition"), this.$t("global.commons.original"));
      if (product.warranty) add(t("warranty"), product.warranty);
      // A plan is canceled, not sent back.
      if (product.return_warranty > 0 || this.basket.type !== ProductType.SUBSCRIPTION.code) {
        const days = Number(product.return_warranty);
        add(t("returns"), days > 0 ? t("returns_within", { count: this.$n(days) }, days) : t("returns_none"));
      }
      const length = Number(item.service_item?.subscription ?? product.outputs?.subscription ?? product.outputs?.days);
      if (service === "SUBSCRIPTION" && length > 0) add(this.$t("order_service.schedule.length"), t("days_from_start", { count: this.$n(length) }, length));
      const units = Number(item.service_item?.charge ?? product.outputs?.charge);
      if (service === "CHARGE" && units > 0) add(t("units"), this.$t("order_service.details.units", { count: this.$n(units) }, units));
      return facts;
    },
  },
  mounted() {
    this.anchors.schedule = !!document.getElementById(SCHEDULE);
    this.anchors.vendor = !!this.source?.anchor && !!document.getElementById(this.source.anchor);
  },
  methods: {
    swatch,
    goTo(id: string) {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      document.getElementById(id)?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    },
    download(file) {
      axios
        .get(window.API.GET_BASKET_ITEM_FILE_DOWNLOAD_LINK(this.shop.id, this.basket.id, file.id))
        .then(({ data }) => {
          if (data.error) return NotificationService.showErrorAlert(null, data.error_msg);
          window.open(data.url, "_blank", "noopener");
        })
        .catch((error) => NotificationService.showLaravelError(error));
    },
  },
};
</script>

<style scoped lang="scss">
.b-order-cart-item-panel {
  container-type: inline-size;
  text-align: start;

  &__grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 22px;
    padding: 0 14px 20px;
  }
  &__side {
    display: flex;
    flex-direction: column;
    gap: 26px;
    min-width: 0;
  }
  &__side--end {
    gap: 24px;
  }
  &__side:empty {
    display: none;
  }
  &__top {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 6px 24px;
    padding-block: 11px 12px;
    border-block: 1px solid rgba(var(--v-theme-on-surface), 0.06);
  }
  &__links {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 4px 20px;
  }
  &__ids {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 0 7px;
  }
  &__links > a,
  &__link {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 0;
    border: 0;
    background: transparent;
    color: rgb(var(--v-theme-primary));
    font: inherit;
    font-size: 13px;
    font-weight: 500;
    line-height: 20px;
    text-decoration: none;
    cursor: pointer;
  }
  &__links > a:hover,
  &__link:hover {
    text-decoration: underline;
  }
  :is(a, button):focus-visible {
    outline: 2px solid rgb(var(--v-theme-primary));
    outline-offset: 2px;
    border-radius: 4px;
  }
  .v-locale--is-rtl &__arrow,
  .v-locale--is-rtl &__links svg {
    transform: scaleX(-1);
  }
  &__notice {
    display: flex;
    gap: 8px;
    margin: 10px 0 0;
    color: var(--sd-modern-muted);
    font-size: 12.5px;
    line-height: 18px;
  }
  &__notice > svg {
    flex: none;
    margin-block-start: 1px;
  }
  &__options {
    display: flex;
    flex-wrap: wrap;
    gap: 12px 28px;
    margin: 0;
  }
  &__options > div {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }
  &__options :is(i, img) {
    flex: none;
    width: 36px;
    height: 36px;
    border-radius: 8px;
    box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.12);
  }
  &__options dt {
    color: var(--sd-modern-muted);
    font-size: 12px;
    font-weight: 400;
    line-height: 17px;
  }
  &__options dd {
    margin: 0;
    font-size: 13px;
    font-weight: 500;
    line-height: 19px;
    overflow-wrap: anywhere;
  }
  &__quote {
    margin: 12px 0 0;
    font-size: 13px;
    line-height: 19px;
    white-space: pre-line;
    overflow-wrap: anywhere;
  }
  &__quote::before {
    content: "“";
  }
  &__quote::after {
    content: "”";
  }
  &__media {
    display: flex;
    gap: 12px;
    margin: 12px 0 0;
    padding: 0;
    list-style: none;
  }
  &__media a {
    display: block;
    width: 64px;
    color: inherit;
    font-size: 12px;
    line-height: 17px;
    text-align: center;
    text-decoration: none;
  }
  &__media a > span {
    display: grid;
    place-items: center;
    height: 48px;
    margin-block-end: 4px;
    border-radius: 9px;
    background: rgba(var(--v-theme-on-surface), 0.08);
    color: var(--sd-modern-muted);
  }
  &__source {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 13px;
    line-height: 19px;
  }
  &__source > :is(img, span) {
    flex: none;
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border-radius: 9px;
    background: rgba(var(--v-theme-on-surface), 0.06);
    object-fit: cover;
  }
  &__source > div {
    min-width: 0;
    font-weight: 500;
    overflow-wrap: anywhere;
  }
  &__source small {
    display: block;
    color: var(--sd-modern-muted);
    font-size: 12px;
    font-weight: 400;
    line-height: 17px;
  }
  &__source + &__link {
    margin-block-start: 6px;
  }
  @container (min-width: 760px) {
    &__grid {
      grid-template-columns: minmax(0, 1fr) 264px;
      align-items: start;
      gap: 20px 40px;
      padding: 2px 22px 24px;
      padding-inline-start: 110px;
    }
    &__top {
      grid-column: 1 / -1;
    }
  }
  @media (max-width: 700px), (pointer: coarse) {
    &__top {
      padding-block: 4px;
    }
    &__links > a,
    &__link {
      min-height: 44px;
    }
  }
}
</style>
