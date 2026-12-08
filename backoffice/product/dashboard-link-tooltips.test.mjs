import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// Link-style buttons on the product dashboard explain where they lead with the shared tooltip.
const root = new URL("../../", import.meta.url);
const read = (file) => readFileSync(new URL(file, root), "utf8");

const files = {
  "backoffice/product/info/abstract-view/BProductInfoAbstractView.vue": ["copy_link", "external", "edit_tags", "included", "resellers", "note_history", "add_note"],
  "backoffice/product/flow/row/location/BProductFlowRowLocation.vue": ["shop_locations", "product_locations"],
  "backoffice/product/flow/row/tax/BProductFlowRowTax.vue": ["tax_profiles"],
  "backoffice/product/flow/row/vendor/BProductFlowRowVendor.vue": ["vendors"],
  "backoffice/product/flow/row/connect/BProductFlowRowConnect.vue": ["connect"],
  "backoffice/product/flow/errors/vendor/BProductFlowErrorsVendor.vue": ["vendors"],
  "backoffice/product/flow/errors/location/BProductFlowErrorsLocation.vue": ["product_locations"],
  "backoffice/product/flow/errors/file/BProductFlowErrorsFile.vue": ["files"],
  "backoffice/product/flow/errors/subscription/BProductFlowErrorsSubscription.vue": ["plans"],
  "backoffice/product/vendor/abstract-view/BProductVendorAbstractView.vue": ["vendor_management"],
  "backoffice/product/vendor/abstract-view/item/BProductVendorAbstractViewItem.vue": ["vendor_open"],
  "backoffice/product/orders/abstract-view/BProductOrdersAbstractView.vue": ["orders"],
  "backoffice/product/orders/sales-performance/BProductOrderSalesPerformance.vue": ["orders"],
  "backoffice/product/inventory/abstract-view/BProductInventoryAbstractView.vue": ["files", "inventory"],
  "backoffice/product/finance/charts/BProductFinanceCharts.vue": ["price_settings"],
  "backoffice/product/rating/charts/BProductRatingCharts.vue": ["rating_criteria"],
  "backoffice/product/marketing/abstract-view/BProductMarketingAbstractView.vue": ["download_list"],
};

// Reads b_product_dashboard.link_help from a dashboard translation file.
function linkHelp(lang) {
  const source = read(`../translate/dashboard/${lang}.ts`);
  const start = source.indexOf("    link_help: {", source.indexOf("  b_product_dashboard: {"));
  const end = source.indexOf("\n    },", start);
  return new Function(`return {${source.slice(start, end + 7)}}`)().link_help;
}

test("product dashboard link buttons carry the shared top tooltip", () => {
  for (const [file, keys] of Object.entries(files)) {
    const source = read(file);
    for (const key of keys) {
      assert.match(source, new RegExp(`link_help\\.(\\$\\{[^}]+\\}|${key})\\.title`), `${file} → ${key}`);
    }
    for (const tooltip of source.match(/<v-tooltip[^>]*>(?=<strong class="sd-modern-tooltip__title">)/g) ?? []) {
      assert.match(tooltip, /activator="parent"/);
      assert.match(tooltip, /location="top"/);
      assert.match(tooltip, /content-class="sd-modern-tooltip text-start"/);
    }
  }
});

test("every link tooltip has English and Persian copy", () => {
  const en = linkHelp("en");
  const fa = linkHelp("fa");
  assert.deepEqual(Object.keys(fa).sort(), Object.keys(en).sort());
  for (const key of new Set(Object.values(files).flat())) {
    for (const copy of [en, fa]) {
      assert.ok(copy[key]?.title && copy[key]?.body, key);
      // `|` is vue-i18n plural syntax; these strings are never pluralized.
      assert.doesNotMatch(copy[key].title + copy[key].body, /\|/, key);
    }
  }
  // See Live Product lives in the app page, outside this package.
  assert.ok(en.live_product?.body && fa.live_product?.body);
});
