/*
 * Copyright (c) 2026. Selldone® Business OS™
 *
 * Author: M.Pajuhaan
 * Web: https://selldone.com
 */

// Vuetify merges display options and sorts breakpoints during startup.
if (typeof Object.hasOwn !== "function") {
  Object.defineProperty(Object, "hasOwn", {
    value: (target: object, key: PropertyKey) =>
      Object.prototype.hasOwnProperty.call(target, key),
    writable: true,
    configurable: true,
  });
}

const copies: Record<
  string,
  (this: ArrayLike<unknown>, ...args: any[]) => unknown[]
> = {
  toSorted(compare?: (a: unknown, b: unknown) => number) {
    return Array.from(this).sort(compare);
  },
  toReversed() {
    return Array.from(this).reverse();
  },
};

for (const [name, copy] of Object.entries(copies)) {
  if (!(name in Array.prototype)) {
    Object.defineProperty(Array.prototype, name, {
      value: copy,
      writable: true,
      configurable: true,
    });
  }
}

export {};
