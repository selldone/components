<!--
  - Copyright (c) 2023-2024. Selldone® Business OS™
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
  <component
    :is="isChecks ? 'div' : modern ? 'section' : 's-widget-box'"
    :title="modern ? undefined : `<h5 class='align-items-center pb-1'>⚡ ${$t('product_flow.title')}</h5>`"
    class="b--product-flow text-start"
    :class="{ 'sd-modern-widget b--product-flow--modern': modern && !isChecks, 'b--product-flow--checks': isChecks }"
    :sub-title="modern ? undefined : $t('product_flow.subtitle')"
  >
    <!-- part="checks": the "Ready to sell" column of the product summary. -->
    <div v-if="isChecks" class="b-product-flow__ready-head">
      <h3>{{ $t('b_product_dashboard.overview.ready_title') }}</h3>
      <span class="sd-modern-status sd-modern-status--plain">
        <span class="sd-modern-status__dot" :class="readiness.blockers ? 'sd-modern-status__dot--error' : readiness.warnings ? 'sd-modern-status__dot--warning' : 'sd-modern-status__dot--success'" aria-hidden="true" />
        {{ readinessLabel }}
      </span>
    </div>
    <header v-else-if="modern" class="sd-modern-header">
      <b-product-overview-title icon="workflow">
        <h2 class="sd-modern-title-text">{{ $t('product_flow.title') }}</h2>
        <p class="sd-modern-subtitle">{{ $t('b_product_dashboard.flow.subtitle') }}</p>
      </b-product-overview-title>
    </header>
    <v-list v-if="part !== 'diagram'" :lines="3" class="border-between-vertical b-product-flow__checks" :rounded="modern ? false : 'xl'">
      <!-- --------------- Connect --------------- -->
      <!-- The summary's source card already shows connect and vendor details. -->
      <b-product-flow-row-connect v-if="!isChecks" :modern="modern"></b-product-flow-row-connect>

      <!-- --------------- Product Health --------------- -->
      <b-product-flow-row-health :modern="modern"></b-product-flow-row-health>

      <!-- ⬬⬬⬬⬬ Error > Marketplace ⬬⬬⬬⬬ -->
      <b-product-flow-errors-vendor :modern="modern"></b-product-flow-errors-vendor>

      <!-- ⬬⬬⬬⬬ Error > File Empty ⬬⬬⬬⬬ -->
      <b-product-flow-errors-file :modern="modern"></b-product-flow-errors-file>

      <!-- --------------- Pricing --------------- -->
      <b-product-flow-row-pricing :modern="modern"></b-product-flow-row-pricing>

      <!-- ⬬⬬⬬⬬ Error > File Empty ⬬⬬⬬⬬ -->
      <b-product-flow-errors-subscription :modern="modern"></b-product-flow-errors-subscription>

      <!-- --------------- Selling location restriction --------------- -->
      <b-product-flow-row-location :modern="modern"></b-product-flow-row-location>

      <!-- ⬬⬬⬬⬬ Error > Location restriction ⬬⬬⬬⬬ -->
      <b-product-flow-errors-location :modern="modern"></b-product-flow-errors-location>

      <!-- --------------- Tax --------------- -->
      <b-product-flow-row-tax :modern="modern"></b-product-flow-row-tax>

      <!-- --------------- Vendor --------------- -->
      <b-product-flow-row-vendor v-if="!isChecks" :modern="modern"></b-product-flow-row-vendor>
    </v-list>

    <!-- --------------- Pods --------------- -->

    <!-- Shared product flowchart renderer with merchant-owned details and routes. -->
    <s-article-flow
      v-if="modern && !isChecks"
      ref="flowChart"
      class="b-product-flow__diagram"
      :block="flowBlock"
      :rail-columns="flowBlock.nodes.length"
      :style="{ '--product-flow-columns': flowBlock.nodes.length }"
      compact interactive
      :active-node="activeStep?.id"
      :detail-id="detailId"
      @select="selectedStep = selectedStep === $event ? null : $event"
      @measure="railColumns = $event.layout.columns"
      @keydown.esc="closeStep"
    >
      <template #caption>
        <div
          v-if="railColumns === flowSteps.length"
          class="b-product-flow__phases"
        >
          <div
            v-for="group in flowGroups"
            :key="group.id"
            :style="{ gridColumn: 'span ' + group.size }"
          >
            {{ $t(`b_product_dashboard.flow.overview.groups.${group.id}`) }}
          </div>
        </div>
      </template>
      <template #node-icon="{ node }">
        <span
          v-if="flowStepById[node.id]?.flags?.length"
          class="b-product-flow__flags"
          aria-hidden="true"
        >
          <flag
            v-for="iso in flowStepById[node.id].flags.slice(0, 3)"
            :key="iso"
            :iso="iso"
            :squared="false"
          />
        </span>
        <img
          v-else-if="flowStepById[node.id]?.image"
          :src="flowStepById[node.id].image"
          class="b-product-flow__node-image"
          alt=""
          width="26"
          height="26"
        />
        <span v-else class="b-product-flow__node-icon" aria-hidden="true"><v-icon size="22">{{ node.icon }}</v-icon></span>
      </template>
      <template #node-indicator>
        <v-icon class="b-product-flow__chevron" size="13" aria-hidden="true">expand_more</v-icon>
      </template>
      <template #node-caption="{ node }">
        <span v-if="node.id === 'pricing' && listingPrice != null" class="b-product-flow__node-summary">
          <u-price :amount="listingPrice" :currency="$product.currency" />
          <span class="d-sr-only">{{ node.caption }}</span>
        </span>
        <span v-else-if="node.caption" class="b-product-flow__node-summary">{{ node.caption }}</span>
      </template>
      <template #node-detail="{ node }">
        <section
          v-if="activeStep && activeStep.id === node.id"
          class="b-product-flow__detail"
          :aria-labelledby="detailId + '-title'"
        >
          <header class="b-product-flow__detail-header">
            <div class="b-product-flow__detail-title">
              <v-icon size="17" aria-hidden="true">{{ node.icon }}</v-icon>
              <h3 :id="detailId + '-title'">{{ node.label }}</h3>
              <span v-if="activeStep.details.source" class="b-product-flow__source">
                {{ activeStep.details.source }}
              </span>
            </div>
            <v-btn
              icon
              size="small"
              variant="text"
              :aria-label="$t('global.actions.close')"
              class="sd-modern-info-button b-product-flow__close"
              @click="closeStep"
            >
              <v-icon size="16" aria-hidden="true">close</v-icon>
              <v-tooltip activator="parent" location="top" open-on-focus content-class="sd-modern-tooltip" :text="$t('global.actions.close')" />
            </v-btn>
          </header>
          <p>{{ node.description }}</p>
          <dl v-if="activeStep.details.facts?.length" class="b-product-flow__facts">
            <div v-for="fact in activeStep.details.facts" :key="fact.label">
              <dt>{{ fact.label }}</dt>
              <dd>
                <u-price v-if="'amount' in fact" :amount="fact.amount" :currency="$product.currency" />
                <bdi v-else>{{ fact.value }}</bdi>
              </dd>
            </div>
          </dl>
          <nav
            v-if="activeStep.links.length"
            :aria-label="$t('b_product_dashboard.flow.overview.related_settings')"
            class="b-product-flow__links"
          >
            <router-link v-for="link in activeStep.links" :key="link.label" :to="link.to">
              <span>{{ link.label }} <v-icon size="14" aria-hidden="true">arrow_forward</v-icon></span>
            </router-link>
          </nav>
        </section>
      </template>
    </s-article-flow>
    <u-pods-panel v-else-if="!modern" color="#ddd">
      <u-pod-node
        icon="add_shopping_cart"
        :title="$t('global.commons.purchase')"
      ></u-pod-node>
      <u-pod-wire forward></u-pod-wire>
      <u-pod-node
        :image="getShopImagePath($product.icon, 64)"
        icon="inventory"
        :title="$t('global.actions.add_to_cart')"
      ></u-pod-node>

      <template v-if="isMarketplace">
        <u-pod-wire forward></u-pod-wire>
        <u-pod-node
          icon="store"
          :title="$t('global.commons.vendor')"
        ></u-pod-node>
      </template>

      <u-pod-wire forward></u-pod-wire>
      <u-pod-node
        icon="monetization_on"
        :title="$t('global.commons.pricing')"
      ></u-pod-node>

      <template v-if="has_valuation">
        <u-pod-wire forward></u-pod-wire>
        <u-pod-node
          :image="require('../../../assets/icons/valuation.svg')"
          :title="$t('global.commons.valuation')"
        ></u-pod-node>
      </template>

      <u-pod-wire forward></u-pod-wire>
      <u-pod-node
        icon="emoji_emotions"
        :title="$t('global.commons.incentives')"
      ></u-pod-node>

      <u-pod-wire forward></u-pod-wire>
      <u-pod-node
        :image="require('../../../assets/icons/tax-3d.svg')"
        :title="$t('global.commons.tax')"
      ></u-pod-node>

      <u-pod-wire forward></u-pod-wire>
      <u-pod-node
        icon="shopping_bag"
        :title="$t('global.commons.checkout')"
      ></u-pod-node>

      <template v-if="$product.type === ProductType.SERVICE.code">
        <u-pod-wire forward></u-pod-wire>
        <u-pod-node
          icon="assignment_turned_in"
          :title="$t('global.commons.confirmation')"
        ></u-pod-node>
      </template>

      <u-pod-wire forward></u-pod-wire>
      <u-pod-node
        icon="credit_score"
        :title="$t('global.commons.payment')"
      ></u-pod-node>

      <u-pod-wire forward></u-pod-wire>
      <u-pod-node
        :image="getProductTypeImage($product.type)"
        :title="$t('global.commons.fulfillment')"
      ></u-pod-node>

      <template v-if="isSubscription">
        <u-pod-wire forward></u-pod-wire>
        <u-pod-node
          icon="repeat"
          :title="$t('global.commons.recurring_payment')"
        ></u-pod-node>
      </template>

      <template v-if="isSubscription && ribbon_link_type">
        <u-pod-wire forward></u-pod-wire>
        <u-pod-node
          :image="ribbon_link_type.image"
          :title="'+ ' + $t('global.commons.order')"
        ></u-pod-node>
      </template>

      <template v-if="connect">
        <u-pod-wire backward forward></u-pod-wire>
        <u-pod-node
          :image="getShopImagePath(connect.icon)"
          :title="connect.name"
        ></u-pod-node>
      </template>
    </u-pods-panel>
  </component>
</template>

<script lang="ts">
import { useId } from "vue";
import BProductOverviewTitle from "@selldone/components-vue/backoffice/product/BProductOverviewTitle.vue";
import SArticleFlow from "../../../article/add-on/flowchart/SArticleFlow.vue";
import UPodsPanel from "../../../ui/pod/panel/UPodsPanel.vue";
import UPodNode from "../../../ui/pod/node/UPodNode.vue";
import UPodWire from "../../../ui/pod/wire/UPodWire.vue";
import { SubscriptionMode } from "@selldone/core-js/enums/subscription/SubscriptionMode";
import { ProductType } from "@selldone/core-js/enums/product/ProductType";
import { LoginModes } from "@selldone/core-js/enums/shop/options/CheckoutOptions";
import { ShopOptionsHelper } from "@selldone/core-js/helper/shop/ShopOptionsHelper";
import { ProductStatus } from "@selldone/core-js/enums/product/ProductStatus";
import type { ShopPermissionRegions } from "@selldone/core-js/enums/permission/ShopPermissions";
import SWidgetBox from "../../../ui/widget/box/SWidgetBox.vue";
import { BusinessModel } from "@selldone/core-js/enums/shop/BusinessModel";
import BProductFlowErrorsVendor from "../../product/flow/errors/vendor/BProductFlowErrorsVendor.vue";
import BProductFlowRowConnect from "../../product/flow/row/connect/BProductFlowRowConnect.vue";
import BProductFlowRowHealth from "../../product/flow/row/health/BProductFlowRowHealth.vue";
import BProductFlowRowPricing from "../../product/flow/row/pricing/BProductFlowRowPricing.vue";
import BProductFlowRowLocation from "../../product/flow/row/location/BProductFlowRowLocation.vue";
import BProductFlowRowTax from "../../product/flow/row/tax/BProductFlowRowTax.vue";
import BProductFlowRowVendor from "../../product/flow/row/vendor/BProductFlowRowVendor.vue";
import BProductFlowErrorsFile from "../../product/flow/errors/file/BProductFlowErrorsFile.vue";
import BProductFlowErrorsLocation from "../../product/flow/errors/location/BProductFlowErrorsLocation.vue";
import BProductFlowErrorsSubscription from "../../product/flow/errors/subscription/BProductFlowErrorsSubscription.vue";
import ProductMixin from "@selldone/components-vue/mixin/product/ProductMixin.ts";
import UPrice from "../../../ui/price/UPrice.vue";

type FlowFact = { label: string; value: string | number } | { label: string; amount: number };
type FlowLink = {
  label: string;
  to: { name: string; hash?: string; query?: Record<string, string | number> };
  region?: keyof typeof ShopPermissionRegions;
};
type FlowDetails = { summary?: string; source?: string; facts?: FlowFact[]; links?: FlowLink[] };

export default {
  name: "FlowProduct",
  mixins: [ProductMixin],
  components: {
    BProductOverviewTitle,
    SArticleFlow,
    UPrice,
    BProductFlowErrorsSubscription,
    BProductFlowErrorsLocation,
    BProductFlowErrorsFile,
    BProductFlowRowVendor,
    BProductFlowRowTax,
    BProductFlowRowLocation,
    BProductFlowRowPricing,
    BProductFlowRowHealth,
    BProductFlowRowConnect,
    BProductFlowErrorsVendor,
    SWidgetBox,
    UPodWire,
    UPodNode,
    UPodsPanel,
  },
  inject: { $shop: {}, $product: {}, $vendor: { default: null } },

  props: {
    modern: { type: Boolean, default: false },
    // Modern overview split: "checks" (Ready to sell rows) or "diagram" (purchase flow card); empty renders both.
    part: { type: String, default: null },
  },

  setup() {
    return { detailId: `product-flow-${useId()}` };
  },

  data: function () {
    return {
      ProductType: ProductType,
      selectedStep: "tax" as string | null,
      railColumns: 0,
    };
  },

  computed: {
    IS_VENDOR_PANEL() {
      /*🟢 Vendor Panel 🟢*/
      return this.$route.params.vendor_id && this.$route.matched.some((record) => record.meta.vendor);
    },
    productScope() {
      return `${this.$shop?.id}:${this.$route.params.vendor_id ?? ""}:${this.$product?.id}`;
    },
    flowSteps() {
      const step = (id, title, icon, image = undefined) => ({
        id, title: this.$t(title), icon, image,
        help: this.$t(`b_product_dashboard.flow.help.${id}`),
      });
      const steps = [step("purchase", "global.commons.purchase", "add_shopping_cart")];
      // Product location rules are checked before the item can enter a cart.
      const locations = this.$product.locations;
      const locationRules = this.$product.location_rules || [];
      if (locationRules.length) {
        const location = step("locations", "b_product_inventory.locations.title", "mode_of_travel");
        steps.push({
          ...location,
          flags: [...new Set([...Object.keys(locations || {}), ...locationRules.map((rule) => rule.country)])],
          note: this.$t("product_location_restrictions.rules.count", { count: locationRules.length }),
          help: this.$t("product_location_restrictions.rules.priority"),
        });
      } else if (locations) {
        const countries = Object.keys(locations);
        const places = countries.map((country) => this.$t("b_product_dashboard.flow.location_place", { country: this.getCountryName(country), count: locations[country]?.length || 0 }));
        const location = step("locations", "b_product_inventory.locations.title", "mode_of_travel");
        steps.push({
          ...location,
          flags: countries,
          // The tile shows three flags; the caption counts the rest.
          note: !countries.length
            ? this.$t("b_product_inventory.locations.scope.product_none")
            : countries.length > 3 ? this.$t("b_product_dashboard.flow.locations_more", { count: countries.length - 3 }) : undefined,
          help: `${location.help} ${countries.length ? this.$t("b_product_dashboard.flow.locations_allowed", { places: places.join(", ") }) : this.$t("b_product_inventory.locations.scope.product_none")}`,
        });
      }
      // Per-order quantity limits; zero means no limit.
      const min = Number(this.$product.limit_min) || 0, max = Number(this.$product.limit_max) || 0;
      const cart = step("cart", "global.actions.add_to_cart", "inventory", this.$product.icon ? this.getShopImagePath(this.$product.icon, 64) : undefined);
      if (min || max) {
        cart.note = [min && this.$t("b_product_dashboard.flow.limit_min", { count: min }), max && this.$t("b_product_dashboard.flow.limit_max", { count: max })].filter(Boolean).join(" · ");
        cart.help += " " + (min && max
          ? this.$t("b_product_dashboard.flow.limit_help_range", { min, max })
          : min ? this.$t("b_product_dashboard.flow.limit_help_min", { min }) : this.$t("b_product_dashboard.flow.limit_help_max", { max }));
      }
      steps.push(cart);
      if (this.isMarketplace) steps.push(step("vendor", "global.commons.vendor", "storefront"));
      steps.push(step("pricing", "global.commons.pricing", "monetization_on"));
      if (this.has_valuation) steps.push(step("valuation", "global.commons.valuation", "tune", require("../../../assets/icons/valuation.svg")));
      steps.push(
        step("incentives", "global.commons.incentives", "local_offer"),
        step("tax", "global.commons.tax", "balance", require("../../../assets/icons/tax-3d.svg")),
        step("checkout", "global.commons.checkout", "shopping_bag"),
      );
      if (this.isService) steps.push(step("confirmation", "global.commons.confirmation", "assignment_turned_in"));
      steps.push(
        step("payment", "global.commons.payment", "credit_score"),
        step("fulfillment", "global.commons.fulfillment", "inventory_2", this.getProductTypeImage(this.$product.type)),
      );
      if (this.isSubscription) steps.push(step("recurring", "global.commons.recurring_payment", "repeat"));
      if (this.isSubscription && this.ribbon_link_type) {
        steps.push({ ...step("linked", "global.commons.order", "shopping_bag", this.ribbon_link_type.image), title: "+ " + this.$t("global.commons.order") });
      }
      if (this.connect) {
        steps.push({ ...step("connect", "global.commons.connect", "cable", this.getShopImagePath(this.connect.icon)), title: this.connect.name, backward: true, note: this.$t("b_product_dashboard.flow.two_way") });
      }
      return steps;
    },
    flowStepById() {
      return Object.fromEntries(this.flowSteps.map((step) => [step.id, step]));
    },
    flowGroups() {
      const storefront = this.flowSteps.findIndex((step) => step.id === "pricing");
      const order = this.flowSteps.findIndex((step) => step.id === "checkout");
      return [
        { id: "storefront", size: storefront },
        { id: "pricing", size: order - storefront },
        { id: "order", size: this.flowSteps.length - order },
      ];
    },
    listingPrice(): number | null {
      const { price, currency } = this.$product;
      return !this.isSubscription && currency && typeof price === "number" && Number.isFinite(price)
        ? price
        : null;
    },
    flowDetails(): Record<string, FlowDetails> {
      const product = this.$product;
      const shop = this.$shop;
      const vendor = this.IS_VENDOR_PANEL;
      const t = (key: string, values?: Record<string, string | number>) =>
        this.$t(`b_product_dashboard.flow.overview.${key}`, values);
      const fact = (label: string, value: string | number): FlowFact => ({ label, value });
      const money = (label: string, amount: number): FlowFact => ({ label, amount });
      const link = (label: string, name: string, region?: FlowLink["region"], hash?: string): FlowLink =>
        ({ label, to: hash ? { name, hash } : { name }, region });
      const edit = (label: string, hash: string) =>
        link(label, vendor ? "Vendor_AddProduct" : "BPageProductEdit", undefined, hash);
      const inventory = link(this.$t("b_product_dashboard.identity.manage_inventory"),
        vendor ? "Vendor_ProductInventoryPage" : "BPageProductInventory");
      const orders = link(this.$t("global.commons.orders"),
        vendor ? "Vendor_ProductOrdersPage" : "BPageProductOrders", "ORDERS");
      const subscription = link(this.$t("global.commons.recurring_payment"),
        vendor ? "Vendor_ProductPage_Subscription" : "BPageProductSubscription");
      const shopSource = t("shop_settings");
      const productSource = t("product_settings");
      const orderSource = t("order_dependent");
      const locationOverride = !!this.flowStepById.locations;
      const countryCount = Array.isArray(shop.countries) ? shop.countries.length : null;
      const productLocations = edit(t("product_locations"), "#locations");
      const shopLocations = link(t("shop_locations"), "BPageShopSettingLocations", "SETTINGS");

      const isFile = product.type === ProductType.FILE.code;
      const hasStock = !isFile && !this.isSubscription &&
        typeof product.quantity === "number" && Number.isFinite(product.quantity);
      const stock = hasStock ? product.quantity : null;
      const compactStock = stock == null ? "" : new Intl.NumberFormat(this.$i18n.locale, {
        notation: "compact", maximumFractionDigits: 1,
      }).format(stock);
      const variants = product.product_variants?.filter((variant) => !variant.deleted_at).length;
      const stockFacts: FlowFact[] = [];
      if (stock != null) stockFacts.push(fact(t("available_inventory"), stock));
      if (variants != null) stockFacts.push(fact(t("variants"), variants));
      if (isFile && Array.isArray(product.files))
        stockFacts.push(fact(this.$t("global.commons.files"), product.files.length));

      const pricingFacts: FlowFact[] = [];
      if (this.listingPrice != null) {
        pricingFacts.push(money(t("list_price"), this.listingPrice));
        if (variants) pricingFacts.push(fact(t("variants"), variants));
        if (!variants && !this.isMarketplace) {
          const discount = this.getProductDiscountAmountByCurrency(shop, product, null, product.currency);
          if (discount > 0) {
            pricingFacts.push(money(t("product_discount"), discount));
            const price = this.priceProductByCurrency(shop, product, null, product.currency, null, product.valuation);
            if (price != null && Number.isFinite(price)) pricingFacts.push(money(t("after_product_discount"), price));
          }
        }
      }
      const plans = Array.isArray(product.subscription_prices)
        ? product.subscription_prices.filter((plan) => !plan.deleted_at)
        : null;
      // A tile caption stays a short phrase; the step's help text carries the full sentence.
      const planCount = this.isSubscription && plans
        ? this.$t("b_product_dashboard.flow.overview.plans_count", plans.length)
        : undefined;

      const profile = shop.tax_profiles?.find((item) => item.id === product.tax_id);
      const tax = product.tax_id ? profile : shop.tax;
      const taxRate = tax?.enable && tax.fix && tax.fix_vat != null
        ? this.$n(Number(tax.fix_vat) / 100, { style: "percent", maximumFractionDigits: 4 })
        : null;
      const taxSummary = tax?.enable === false ? t("tax_disabled") : taxRate ??
        (tax?.enable && !tax.fix ? t("location_based") : undefined);
      const taxFacts: FlowFact[] = [];
      if (product.tax_id || tax) taxFacts.push(fact(t("assigned_profile"), profile?.name ??
        (product.tax_id ? this.$t("global.commons.unavailable") : t("shop_default"))));
      if (taxSummary) taxFacts.push(fact(t("profile_rate"), taxSummary));
      if (tax?.enable && tax.fix && tax.shipping && tax.fix_shipping != null) {
        taxFacts.push(fact(this.$t("global.commons.shipping"),
          this.$n(Number(tax.fix_shipping) / 100, { style: "percent", maximumFractionDigits: 4 })));
      }
      const checkout = !vendor && Array.isArray(shop.options) ? ShopOptionsHelper.GetCheckout(shop) : null;
      const checkoutMode = LoginModes.find((mode) => mode.id === checkout?.mode);
      const gateways = !vendor && this.readShopAccess("ACCOUNTING") && Array.isArray(shop.shop_gateways)
        ? shop.shop_gateways.filter((entry) => entry.enable && entry.gateway?.enable)
        : null;
      const planGateways = plans && gateways
        ? [...new Set(gateways.filter((entry) => plans.some((plan) => plan.gateway_code === entry.gateway.code))
            .map((entry) => entry.gateway.name).filter(Boolean))]
        : [];
      const paymentFacts: FlowFact[] = [];
      if (!this.isSubscription && product.currency)
        paymentFacts.push(fact(this.$t("global.commons.currency"), product.currency));
      if (planGateways.length) paymentFacts.push(fact(t("payment_gateways"), planGateways.join(", ")));
      else if (!this.isSubscription && gateways) paymentFacts.push(fact(t("enabled_gateways"), gateways.length));

      const outputs = edit(this.$t(this.isService ? "service_design.refined.title" : "add_product.menu.outputs"), "#outputs");
      const connectLink = link(this.$t("shop_connect.list.title"), "BPageShopChannelConnect", "CHANNELS");
      if (this.connect?.id) connectLink.to.query = { connect_id: this.connect.id };
      const status = ProductStatus[product.status];
      const fulfillment = this.getProductTypeName(product.type);
      const taxSettings = link(this.$t("product_flow.tax.tax_profiles"), "BPageShopFinanceTax", "ACCOUNTING",
        profile ? `#profile-${profile.id}` : product.tax_id ? undefined : "#default");

      return {
        purchase: {
          summary: locationOverride ? t("product_override") :
            (countryCount != null ? t("countries_count", { count: countryCount }) : undefined),
          source: locationOverride ? productSource : shopSource,
          facts: [
            ...(status || product.deleted_at ? [
              fact(this.$t("global.commons.status"), this.$t(product.deleted_at ? "global.commons.deleted" : status.name)),
            ] : []),
            ...(!locationOverride && countryCount != null ? [fact(t("accepted_countries"), countryCount)] : []),
          ],
          links: [shopLocations, productLocations],
        },
        locations: { source: productSource, links: [productLocations, shopLocations] },
        cart: {
          source: productSource,
          summary: stock === 0 ? this.$t("global.commons.out_of_stock") : stock != null
            ? t("in_stock_count", { count: compactStock })
            : !isFile && !this.isSubscription ? t("stock_unavailable") : undefined,
          facts: stockFacts,
          links: [inventory, ...(this.isPhysical ? [edit(t("quantity_limits"), "#extra")] : [])],
        },
        vendor: {
          source: productSource,
          links: shop.marketplace?.enable
            ? [link(this.$t("global.commons.vendor"), vendor ? "Vendor_ProductPage_Vendors" : "BPageProductVendors")]
            : [],
        },
        pricing: {
          source: productSource,
          summary: this.listingPrice != null ? t("list_price") : planCount,
          facts: pricingFacts,
          links: [edit(this.$t("global.commons.pricing"), "#price")],
        },
        valuation: {
          source: productSource,
          summary: t("form_assigned"),
          facts: [fact(t("assigned_profile"), product.valuation?.title || t("form_assigned")),
            fact(t("valuation_price_effect"), t("selected_options"))],
          links: [edit(t("edit_valuation"), "#general"),
            link(this.$t("global.commons.valuation"), "BPageShopFinanceValuations", "ACCOUNTING")],
        },
        incentives: {
          source: orderSource,
          summary: t("eligibility_varies"),
          links: [
            link(this.$t("global.commons.Discount"), "BPageShopIncentivesDiscountCode", "INCENTIVES"),
            link(this.$t("global.commons.coupon"), "BPageShopIncentivesCoupon", "INCENTIVES"),
            link(this.$t("global.commons.offer"), "BPageShopIncentivesOffer", "INCENTIVES"),
          ],
        },
        tax: {
          source: this.isSubscription ? orderSource : product.tax_id ? t("product_override") : shopSource,
          summary: this.isSubscription ? undefined : taxSummary ??
            (product.tax_id ? t("product_override") : tax ? t("shop_default") : undefined),
          facts: this.isSubscription ? [] : taxFacts,
          links: [
            ...(!vendor && !product.deleted_at ? [link(t("product_tax_settings"), "BPageProductEdit", "ACCOUNTING", "#tax")] : []),
            taxSettings,
          ],
        },
        checkout: {
          source: shopSource,
          summary: t("shop_flow"),
          facts: checkoutMode ? [fact(t("checkout_timing"), this.$t(checkoutMode.title))] : [],
          links: [
            link(t("checkout_timing"), "BPageShopSettingFlow", "SETTINGS", "#timing"),
            link(t("checkout_form"), "BPageShopSettingFlow", "SETTINGS", "#form"),
            ...(this.isPhysical ? [link(t("checkout_shipping"), "BPageShopSettingFlow", "SETTINGS", "#shipping")] : []),
          ],
        },
        confirmation: { source: productSource, links: [outputs, orders] },
        payment: {
          source: orderSource,
          summary: t("shop_gateways"),
          facts: paymentFacts,
          links: [...(this.isSubscription ? [inventory] : []),
            link(t("payment_gateways"), "BPageShopFinanceGateways", "ACCOUNTING")],
        },
        fulfillment: {
          summary: this.isPhysical ? this.$t("global.commons.delivery") : fulfillment,
          facts: fulfillment ? [fact(this.$t("global.commons.product_type"), fulfillment)] : [],
          links: [
            ...(this.isPhysical ? [link(t("delivery_settings"), "BPageShopLogisticShipping", "LOGISTIC")] : []),
            ...(this.isVirtual || this.isService ? [outputs] : []),
            ...(isFile ? [inventory] : []),
            ...(this.isSubscription ? [subscription] : []),
            orders,
          ],
        },
        recurring: { source: productSource, summary: planCount, links: [inventory, subscription] },
        linked: { source: productSource, links: [subscription, orders] },
        connect: { source: productSource, links: [connectLink] },
      };
    },
    activeStep() {
      const step = this.selectedStep && this.flowStepById[this.selectedStep];
      if (!step) return null;
      const details = this.flowDetails[step.id];
      const links = (details.links || []).filter(({ to, region }) => {
        if (!this.$router.hasRoute(to.name)) return false;
        if (!region) return true;
        if (!this.IS_VENDOR_PANEL) return this.readShopAccess(region);
        /*🟢 Vendor Panel 🟢*/
        return to.name === "Vendor_ProductOrdersPage" && this.$vendor && this.readVendorAccess(this.$vendor, "ORDERS");
      });
      return { id: step.id, details, links };
    },
    // The steps as a linear SArticleFlow block; trusted runtime data, never stored in an article.
    flowBlock() {
      const steps = this.flowSteps;
      return {
        type: "flow",
        title: this.$t("product_flow.title"),
        description: this.$t("b_product_dashboard.flow.subtitle"),
        animated: true,
        nodes: steps.map((step) => ({
          id: step.id,
          label: step.title,
          description: step.id === "tax" && this.isSubscription
            ? this.$t("product_flow.tax.description.subscription_tax_msg")
            : step.help,
          icon: step.icon,
          caption: step.note || this.flowDetails[step.id]?.summary || "",
          outcome: null,
        })),
        edges: steps.slice(1).map((step, index) => ({ from: steps[index].id, to: step.id, label: "" })),
      };
    },
    isMarketplace() {
      return this.$shop.model === BusinessModel.MARKETPLACE.code;
    },
    isChecks() {
      return this.modern && this.part === "checks";
    },
    // Ready to sell status: red rows below block sales; a missing image (amber row) only weakens listings and shares.
    readiness() {
      const product = this.$product;
      const isFile = product.type === ProductType.FILE.code;
      const locations = product.locations ? Object.values(product.locations) : null;
      return {
        blockers: [
          !isFile && !(product.quantity > 0),
          isFile && !product.files?.length,
          product.price === 0,
          this.isSubscription && !product.subscription_prices?.length,
          locations && ((!product.location_rules?.length && !locations.length) || locations.some((zips) => !zips.length)),
          this.isMarketplace && !this.IS_VENDOR_PANEL && !product.vendor && !product.vendors?.length,
        ].filter(Boolean).length,
        warnings: product.icon ? 0 : 1,
      };
    },
    readinessLabel() {
      const { blockers, warnings } = this.readiness;
      if (!blockers && !warnings) return this.$t("b_product_dashboard.overview.ready_ok");
      return [
        blockers && this.$t("b_product_dashboard.overview.ready_blockers", blockers),
        warnings && this.$t("b_product_dashboard.overview.ready_warnings", warnings),
      ].filter(Boolean).join(" · ");
    },

    isPhysical() {
      return this.$product.type === ProductType.PHYSICAL.code;
    },
    isVirtual() {
      return this.$product.type === ProductType.VIRTUAL.code;
    },
    isService() {
      return this.$product.type === ProductType.SERVICE.code;
    },
    isSubscription() {
      return this.$product.type === ProductType.SUBSCRIPTION.code;
    },

    ribbon() {
      return this.$product.ribbon;
    },
    subscription_mode() {
      return SubscriptionMode[this.ribbon?.mode];
    },
    ribbon_link_type() {
      return this.subscription_mode?.link_type;
    },

    has_valuation() {
      return !!this.$product.valuation;
    },

    connect() {
      return this.$product.connect;
    },
  },

  watch: {
    productScope() {
      this.selectedStep = "tax";
    },
    flowStepById(steps) {
      if (this.selectedStep && !steps[this.selectedStep]) this.selectedStep = null;
    },
  },

  methods: {
    closeStep(event?: KeyboardEvent | MouseEvent) {
      if (!this.selectedStep) return;
      const node = this.selectedStep;
      this.selectedStep = null;
      if (event && "key" in event && event.key === "Escape") event.stopPropagation();
      this.$nextTick(() => this.$refs.flowChart?.focusNode(node));
    },
  },
};
</script>

<style lang="scss" scoped>
.b--product-flow {
  :deep(.v-list) {
    .v-list-item .v-list-item__prepend .v-icon {
      opacity: 1 !important;
    }

    .v-list-item-subtitle {
      --v-medium-emphasis-opacity: 1;
    }
  }
}

.b--product-flow--modern {
  padding: 22px;
  border-radius: 15px;
  font-size: 14px;
  line-height: 22px;
  container: product-flow / inline-size;

  .sd-modern-header { margin-bottom: 18px; }

  :deep(.b-product-flow__checks) { padding: 0; background: transparent; border-radius: 0; }
  :deep(.b-product-flow__checks > .v-row) { margin: 0; align-items: center; gap: 8px; }
  :deep(.v-list-item) { min-height: 0; padding: 12px 0; flex: 1 1 300px; }
  :deep(.v-list-item__prepend) { align-self: start; margin-top: 2px; }
  :deep(.v-list-item__prepend > .v-icon) { font-size: 20px; margin-inline-end: 14px; }
  :deep(.v-list-item__prepend > .v-avatar) { width: 28px; height: 28px; margin-inline-end: 12px; }
  :deep(.v-list-item-title) { font-size: 14px; line-height: 22px; font-weight: 500; white-space: normal; }
  :deep(.v-list-item-subtitle) { font-size: 12px; line-height: 19px; white-space: normal; -webkit-line-clamp: unset; }
  :deep(.v-list-item-subtitle .sd-modern-status__dot) {
    display: inline-block; vertical-align: middle; margin-inline-end: 6px;
  }
  :deep(.v-row > .text-end) { flex: 0 1 auto !important; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; }
  :deep(.b-product-flow__alert) { background: var(--sd-modern-inset); border-radius: 10px; padding: 4px 12px; }
  :deep(.b-product-flow__alert .v-list-item__prepend > .v-icon) { color: rgb(var(--v-theme-error)); animation: none; }
  :deep(.b-product-flow__location) { background: var(--sd-modern-inset); color: rgb(var(--v-theme-on-surface)); }

  // Keep the shared measured rail and give the merchant tiles the compact overview treatment.
  .b-product-flow__diagram {
    margin-block-start: 18px;
    --doc-flow-accent-rgb: var(--v-theme-primary);

    :deep(.api-doc-content__legend) { display: none; }
    :deep(.api-doc-content__flow--compact) {
      padding: 14px;
      border-radius: 12px;
      background: rgb(var(--v-theme-surface));
    }
    :deep(.api-doc-content__tile) {
      align-items: stretch;
      gap: 3px;
      border-radius: 10px;
      background: color-mix(in srgb, rgb(var(--v-theme-surface)) 97%, rgb(var(--v-theme-on-surface)));
      text-align: start;
    }
    :deep(.api-doc-content__stage--compact .api-doc-content__tile) {
      min-block-size: 94px;
      padding: 10px 12px;
    }
    :deep(.api-doc-content__tile[aria-expanded="true"]) {
      border-color: rgb(var(--v-theme-primary));
      background: color-mix(in srgb, rgb(var(--v-theme-surface)) 93%, rgb(var(--v-theme-primary)));
    }
    :deep(.api-doc-content__tile-head) {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 8px 3px;
      align-items: start;
    }
    // Labels and captions keep whole words and stop at two lines each, so every tile has the same short rhythm.
    :deep(.api-doc-content__tile-head strong) {
      grid-row: 2;
      grid-column: 1 / -1;
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      overflow: hidden;
      padding: 0;
      color: inherit;
      font-size: 12px;
      font-weight: 650;
      line-height: 15px;
      overflow-wrap: normal;
      hyphens: auto;
    }
    :deep(.api-doc-content__tile[aria-expanded="true"] .b-product-flow__chevron) {
      color: rgb(var(--v-theme-primary));
      transform: rotate(180deg);
    }
    :deep(.api-doc-content__stage--compact-column .api-doc-content__tile) {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, auto);
      align-items: center;
      min-block-size: 49px;
      padding: 9px 36px 9px 12px;
      padding-inline: 12px 36px;
    }
    :deep(.api-doc-content__stage--compact-column .api-doc-content__tile-head) {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    :deep(.api-doc-content__stage--compact-column .b-product-flow__chevron) {
      position: absolute;
      inset-inline-end: 12px;
      inset-block-start: calc(50% - 6px);
    }
    :deep(.api-doc-content__stage--compact-column .b-product-flow__node-summary) { text-align: end; }
  }
  .b-product-flow__node-icon, .b-product-flow__flags {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    min-width: 0;
    height: 20px;
  }
  .b-product-flow__node-icon :deep(.v-icon) { font-size: 18px !important; }
  .b-product-flow__node-image { width: 20px; height: 20px; object-fit: contain; }
  .b-product-flow__chevron { color: var(--sd-modern-muted); }
  .b-product-flow__node-summary {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    overflow: hidden;
    min-width: 0;
    color: var(--sd-modern-muted);
    font-size: 11px;
    line-height: 14px;
    overflow-wrap: normal;
    hyphens: auto;
  }
  .b-product-flow__diagram :deep(.api-doc-content__stage--compact-column) .b-product-flow__node-summary { -webkit-line-clamp: 1; }
  .b-product-flow__phases {
    display: grid;
    grid-template-columns: repeat(var(--product-flow-columns), minmax(0, 1fr));
    gap: 14px;
    margin-block-end: 7px;
    padding-inline: 2px;
    color: var(--sd-modern-muted);
    font-size: 12px;
    font-weight: 550;
    line-height: 16px;

    > div {
      display: flex;
      align-items: center;
      gap: 8px;
      &::after { content: ""; flex: 1; border-block-start: 1px solid var(--sd-modern-border); }
    }
  }

  .b-product-flow__detail {
    min-width: 0;
    margin-block-start: 10px;
    padding: 10px 14px 0;
    border: 1px solid var(--sd-modern-border);
    border-radius: 11px;
    background: rgb(var(--v-theme-surface));
    font-size: 13px;
    line-height: 19px;
    overflow-wrap: anywhere;

    > p { margin: 0 0 12px; color: var(--sd-modern-muted); }
  }
  .b-product-flow__detail-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }
  .b-product-flow__detail-title {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;

    h3 { margin: 0; font-size: 15px; font-weight: 650; line-height: 21px; }
    > .v-icon { color: rgb(var(--v-theme-primary)); }
  }
  .b-product-flow__source {
    padding: 2px 6px;
    border-radius: 4px;
    background: var(--sd-modern-inset);
    color: var(--sd-modern-muted);
    font-size: 11px;
    line-height: 15px;
  }
  .b-product-flow__close {
    flex: none;
    width: 34px;
    height: 34px;
  }
  .b-product-flow__facts {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 28px;
    margin: 0 0 10px;

    dt { color: var(--sd-modern-muted); font-size: 11px; line-height: 15px; }
    dd { margin: 1px 0 0; font-size: 13px; font-weight: 600; line-height: 18px; }
  }
  .b-product-flow__links {
    display: flex;
    flex-wrap: wrap;
    column-gap: 18px;
    border-block-start: 1px solid var(--sd-modern-border);

    a {
      display: inline-flex;
      align-items: center;
      min-block-size: 44px;
      color: rgb(var(--v-theme-primary));
      font-size: 12px;
      font-weight: 550;
      text-decoration: none;

      > span {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        border-block-end: 1px solid currentColor;
      }
    }
    &:dir(rtl) .v-icon { transform: scaleX(-1); }
  }
}
// Ready to sell: one compact row per check (label above, value and status below, actions at the end).
.b--product-flow--checks {
  min-width: 0;
  font-size: 13px;
  line-height: 20px;

  .b-product-flow__ready-head {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-block-end: 2px;
    h3 { flex: 1; margin: 0; font-size: 14px; line-height: 22px; font-weight: 600; }
    .sd-modern-status { font-size: 12px; line-height: 18px; }
  }
  :deep(.b-product-flow__checks) { padding: 0; background: transparent; border-radius: 0; overflow: visible; }
  :deep(.b-product-flow__checks > *) { border-color: var(--sd-modern-border) !important; }
  :deep(.b-product-flow__checks > .v-row) { margin: 0; align-items: flex-start; flex-wrap: nowrap; gap: 4px 8px; }
  :deep(.v-list-item) { min-height: 0; padding: 10px 0; flex: 1 1 auto; min-width: 0; }
  :deep(.v-list-item__prepend) { align-self: start; margin-top: 1px; }
  :deep(.v-list-item__prepend > .v-icon) { font-size: 17px; opacity: 1; }
  :deep(.v-list-item__spacer) { width: 10px !important; }
  :deep(.v-list-item-title) { font-size: 12px; line-height: 18px; font-weight: 400; color: var(--sd-modern-muted); white-space: normal; }
  :deep(.v-list-item-subtitle) {
    display: block;
    font-size: 13px;
    line-height: 20px;
    color: rgb(var(--v-theme-on-surface));
    opacity: 1;
    white-space: normal;
    -webkit-line-clamp: unset;
  }
  :deep(.b-product-flow__caption) { color: var(--sd-modern-muted); font-size: 12px; line-height: 18px; }
  :deep(.v-list-item-subtitle .sd-modern-status__dot) { display: inline-block; vertical-align: middle; margin-inline-end: 6px; }
  :deep(.v-row > .text-end) { flex: 0 0 auto !important; display: flex; flex-direction: column; align-items: flex-end; padding-block-start: 6px; }
  :deep(.b-product-flow__alert) {
    margin-block: 6px;
    padding: 0 10px;
    border-radius: 10px;
    background: color-mix(in srgb, rgb(var(--v-theme-error)) 7%, rgb(var(--v-theme-surface)));
  }
  :deep(.b-product-flow__alert .v-list-item-title) { color: rgb(var(--v-theme-on-surface)); font-size: 13px; font-weight: 500; }
  :deep(.b-product-flow__alert .v-list-item-subtitle) { color: var(--sd-modern-muted); font-size: 12px; line-height: 18px; }
  :deep(.b-product-flow__alert .v-list-item__prepend > .v-icon) { color: rgb(var(--v-theme-error)); animation: none; }
}
@media (max-width: 600px) {
  .b--product-flow--checks :deep(.b-product-flow__checks > .v-row) { flex-wrap: wrap; }
  .b--product-flow--checks :deep(.v-row > .text-end) { flex-direction: row; flex-wrap: wrap; width: 100%; justify-content: flex-start; padding: 0 0 8px 27px; }
}
@media (max-width: 600px) {
  .b--product-flow--modern {
    padding: 16px 12px;
    border-radius: 12px;
    :deep(.v-row > .text-end) { justify-content: flex-start; width: 100%; padding-inline-start: 40px; }
    :deep(.v-list-item) { flex-basis: 100%; }
  }
}
@media (pointer: coarse) {
  .b--product-flow--modern .b-product-flow__close { width: 44px; height: 44px; }
}
@container product-flow (min-width: 880px) {
  .b--product-flow--modern .b-product-flow__diagram {
    :deep(.api-doc-content__flow--compact) { overflow-x: auto; scrollbar-width: thin; }
    // One rail with readable 92px tiles: nine steps fit the content width, longer flows scroll inside the figure.
    :deep(.api-doc-content__stage), .b-product-flow__phases {
      min-inline-size: calc(var(--product-flow-columns) * 106px - 14px);
    }
    :deep(.api-doc-content__detail) { position: sticky; inset-inline-start: 0; }
  }
}
</style>
