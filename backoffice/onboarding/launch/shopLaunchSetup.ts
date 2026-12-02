import type { Domain, Gateway, ShopGateway } from "@selldone/core-js/models";

type ShopSetupSnapshot = {
  catalog_summary?: {
    products: Record<string, number>;
    categories: number;
  } | null;
  currencies?: string[] | null;
  shop_gateways?: ShopGateway[] | null;
  domains?: Domain[] | null;
  model?: string | null;
  marketplace?: { mode?: string } | null;
  transportations?: {
    enable: boolean;
    title?: string | null;
    type: string;
    marketplace?: boolean;
  }[] | null;
  warehouse?: {
    location?: { lat?: number | string; lng?: number | string } | null;
    address?: string | null;
  } | null;
  ribbon?: { shipping?: boolean } | null;
};

export function getShopLaunchSetup(shop: ShopSetupSnapshot) {
  const catalog = shop.catalog_summary;
  const productCount = catalog
    ? Object.values(catalog.products).reduce((sum, count) => sum + count, 0)
    : null;

  const currencies = shop.currencies || [];
  const onlineGateways: Gateway[] = [];
  const offlineGateways: Gateway[] = [];
  for (const { enable, livemode, gateway } of shop.shop_gateways || []) {
    if (!enable || !gateway?.enable || !currencies.includes(gateway.currency)) continue;

    if (gateway.type === "cod" || gateway.type === "cash" || gateway.type === "dir") {
      offlineGateways.push(gateway);
    } else if (livemode && (gateway.type === "online" || gateway.type === "blockchain")) {
      onlineGateways.push(gateway);
    }
  }
  const checkoutGateways = [
    ...onlineGateways,
    ...offlineGateways.filter(({ type }) => type !== "cash"),
  ];

  const domains = (shop.domains || []).filter(
    (domain) => domain.enable && domain.approved &&
      (domain.externally_hosted || (domain.ssl && !domain.error)),
  );
  const directVendorShipping = shop.model === "marketplace" && shop.marketplace?.mode === "Direct";
  const deliveryMethods = (shop.transportations || []).filter(
    (item) => item.enable && (!directVendorShipping || item.marketplace),
  );
  const { lat, lng } = shop.warehouse?.location || {};
  const warehouseReady = !!shop.warehouse?.address?.trim() &&
    lat != null && String(lat).trim() !== "" && Math.abs(Number(lat)) <= 90 &&
    lng != null && String(lng).trim() !== "" && Math.abs(Number(lng)) <= 180;
  const noShipping = !!productCount && !catalog?.products.PHYSICAL &&
    !(catalog?.products.SUBSCRIPTION && shop.ribbon?.shipping);

  return {
    catalog,
    productCount,
    onlineGateways,
    offlineGateways,
    checkoutGateways,
    checkoutCurrencies: [...new Set(checkoutGateways.map(({ currency }) => currency))],
    domains,
    deliveryMethods,
    warehouseReady,
    noShipping,
    shippingReady: noShipping || (warehouseReady && deliveryMethods.length > 0),
  };
}
