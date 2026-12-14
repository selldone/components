// Shared by the payout dialog tests: load a real SFC's options with stubbed
// imports, and give it a plain `this` with data, props, computed and methods.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import {
  compileScript,
  compileStyleAsync,
  compileTemplate,
  parse,
} from "@vue/compiler-sfc";
import ts from "typescript";

const HERE = new URL("../", import.meta.url); // …/vendor/payout/

export const read = (path) => readFileSync(new URL(path, HERE), "utf8");
export const plain = (value) => JSON.parse(JSON.stringify(value)); // Values made inside the vm realm.

export const requests = [];
export const notices = [];
export const replies = { get: {}, post: {}, delete: {} };

const CURRENCIES = {
  USD: { floats: 2 },
  EUR: { floats: 2 },
  JPY: { floats: 0 },
};
const axios = Object.fromEntries(
  ["get", "post", "delete"].map((verb) => [
    verb,
    (url, body) => {
      requests.push([verb, url, body]);
      return Promise.resolve({ data: replies[verb][url] ?? {} });
    },
  ]),
);
const window = {
  API: {
    GET_SHOP_VENDOR_ACCOUNTS: (shop) => `/shops/${shop}/vendor-accounts`,
    POST_SHOP_VENDOR_PAYMENT_ADD: (shop) => `/shops/${shop}/vendor-payments`,
    POST_SHOP_VENDOR_PAYMENT_REVERSE_TRANSFER: (shop, id) =>
      `/shops/${shop}/vendor-payments/${id}/reverse`,
    DELETE_SHOP_VENDOR_PAYMENT: (shop, id) =>
      `/shops/${shop}/vendor-payments/${id}`,
  },
};
const notification = Object.fromEntries(
  ["showErrorAlert", "showLaravelError", "showSuccessAlert"].map((name) => [
    name,
    (...args) => notices.push([name, ...args]),
  ]),
);

function run(source) {
  const exports = {};
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const require = (name) => {
    if (name.endsWith("/Currency.ts")) return { Currency: CURRENCIES };
    if (name.includes("NotificationService"))
      return { __esModule: true, default: notification };
    if (name.endsWith("vendorWallets")) return wallets;
    return { default: {} }; // Child components and mixins.
  };
  vm.runInNewContext(outputText, { exports, require, axios, window, console });
  return exports;
}

/** The real `wallet/vendorWallets.ts`. */
export const wallets = run(read("wallet/vendorWallets.ts"));

/** Component options of a payout SFC, path relative to `vendor/payout/`. */
export function load(path) {
  const { descriptor } = parse(read(path), { filename: path });
  return run(descriptor.script.content).default;
}

/** A plain `this`: `$t` returns the key, `$emit` records into `events`. */
export function fixture(options, props = {}, data = {}) {
  const events = [];
  const state = {
    ...(options.data?.() || {}),
    ...props,
    ...data,
    events,
    $t: (key, values) =>
      values && Object.keys(values).length
        ? `${key} ${JSON.stringify(values)}`
        : key,
    $n: (value) => String(value),
    $i18n: { locale: "en" },
    $emit: (...args) => events.push(args),
  };
  for (const [name, fn] of Object.entries(options.methods || {}))
    state[name] = fn.bind(state);
  for (const [name, fn] of Object.entries(options.computed || {}))
    Object.defineProperty(state, name, { get: () => fn.call(state) });
  return state;
}

export const settle = () => new Promise((resolve) => setImmediate(resolve));

/** Template, script and styles compile, `<style src>` files included. */
export async function compiles(path) {
  const { descriptor, errors } = parse(read(path), { filename: path });
  assert.deepEqual(errors, [], path);
  const script = compileScript(descriptor, { id: path });
  const template = compileTemplate({
    source: descriptor.template.content,
    filename: path,
    id: path,
    compilerOptions: { bindingMetadata: script.bindings },
  });
  assert.deepEqual(template.errors, [], path);
  for (const style of descriptor.styles) {
    const source = style.src
      ? readFileSync(new URL(style.src, new URL(path, HERE)), "utf8")
      : style.content;
    const result = await compileStyleAsync({
      source,
      filename: path,
      id: `data-v-${path.length}`,
      scoped: style.scoped,
      preprocessLang: style.lang,
    });
    assert.deepEqual(result.errors, [], path);
  }
}

/**
 * Keys a file's own `t()` asks for, prefixed, plus the full
 * `marketplace_payouts_list.*` keys it names. Ternary branches count; the
 * strings a condition compares (`x === "stripe" ?`) do not.
 */
export function keysOf(path, prefix) {
  const source = read(path);
  const keys = [];
  for (const [, dollar, args] of source.matchAll(
    /(\$)?\bt\(\s*((?:[^(),]|\([^()]*\))*)/g,
  ))
    for (const [, key] of args
      .trim()
      .matchAll(/(?:^|[?:]\s*)["']([a-z_][\w.]*)["']/g))
      if (key.startsWith("marketplace_payouts_list.")) keys.push(key);
      else if (!dollar) keys.push(prefix + key);
  for (const [, key] of source.matchAll(
    /["'`](marketplace_payouts_list\.[\w.]+)["'`]/g,
  ))
    keys.push(key);
  return keys;
}
