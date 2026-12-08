export const ORDER_PAGE_SIZES = [10, 20, 50, 100] as const;

const STORAGE_KEY = "selldone.orders.page-size";

export function readOrderPageSize(limit = 100): number {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return ORDER_PAGE_SIZES.find(size => size <= limit && String(size) === saved) ?? 10;
  } catch {
    return 10;
  }
}

export function saveOrderPageSize(size: number) {
  if (!ORDER_PAGE_SIZES.some(option => option === size)) return;

  try {
    window.localStorage.setItem(STORAGE_KEY, String(size));
  } catch {
    // The selection still applies when the browser blocks storage.
  }
}
