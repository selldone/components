import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { JSDOM } from "jsdom";
import { compileScript, compileTemplate, parse } from "@vue/compiler-sfc";
import ts from "typescript";

// Renders the real widget with a fake provider global; no provider script is fetched.
const dom = new JSDOM("<!doctype html><html><head></head><body></body></html>");
for (const name of ["window", "document", "Element", "SVGElement", "HTMLElement", "Node"]) globalThis[name] = dom.window[name];
const Vue = await import("vue");
const fileUrl = new URL("./SShopLoginCaptcha.vue", import.meta.url);
const { descriptor } = parse(readFileSync(fileUrl, "utf8"));
const settle = async () => { for (let i = 0; i < 3; i++) { await Vue.nextTick(); await new Promise(setImmediate); } };
const load = (source) => {
  const module = { exports: {} };
  const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, esModuleInterop: false, module: ts.ModuleKind.CommonJS } }).outputText;
  new Function("exports", "require", "module", js)(module.exports, () => Vue, module);
  return module.exports;
};
const { render } = load(compileTemplate({ source: descriptor.template.content, filename: fileUrl.pathname, id: "captcha" }).code);
const component = load(compileScript(descriptor, { id: "captcha" }).content).default;

function fakeProvider() {
  const calls = { render: [], reset: [], remove: [] };
  return {
    calls,
    render: (el, options) => { calls.render.push({ el, options }); return "widget-1"; },
    reset: (id) => calls.reset.push(id),
    remove: (id) => calls.remove.push(id),
  };
}

async function mount(captcha, action = "sms") {
  const tokens = [];
  const root = document.createElement("div");
  document.body.append(root);
  const app = Vue.createApp({
    render: () => Vue.h({ ...component, render }, { action, "onUpdate:modelValue": (value) => tokens.push(value), ref: "widget" }),
  });
  app.provide("$shop", { captcha });
  app.config.globalProperties.$t = (key) => key;
  const vm = app.mount(root);
  await settle();
  return { app, root, tokens, widget: () => vm.$refs.widget };
}

test("renders nothing without a CAPTCHA or when this request is not protected", async () => {
  window.turnstile = fakeProvider();
  for (const captcha of [null, { provider: "turnstile", site_key: "site", email: true, sms: false }, { provider: "unknown", site_key: "site", sms: true }]) {
    const { app, root } = await mount(captcha);
    assert.equal(root.querySelector(".s-shop-login-captcha"), null);
    app.unmount();
  }
  assert.equal(window.turnstile.calls.render.length, 0);
});

test("renders the provider widget with the site key and reports, expires and resets the token", async () => {
  const provider = (window.turnstile = fakeProvider());
  const { app, root, tokens, widget } = await mount({ provider: "turnstile", site_key: "0x4AAAA-site", email: true, sms: true });

  const [{ el, options }] = provider.calls.render;
  assert.equal(el, root.querySelector(".s-shop-login-captcha__box"));
  assert.equal(options.sitekey, "0x4AAAA-site");
  options.callback("solved-token");
  options["expired-callback"]();
  assert.deepEqual(tokens, ["solved-token", null]);

  widget().reset();
  assert.deepEqual(provider.calls.reset, ["widget-1"]);
  assert.equal(tokens.at(-1), null, "A used token is cleared.");
  app.unmount();
  assert.deepEqual(provider.calls.remove, ["widget-1"]);
});

test("loads a provider script once with explicit rendering, and explains a blocked script", async () => {
  delete window.hcaptcha;
  const first = await mount({ provider: "hcaptcha", site_key: "uuid-site", email: true }, "email");
  const second = await mount({ provider: "hcaptcha", site_key: "uuid-site", email: true }, "email");
  const scripts = [...document.head.querySelectorAll("script")].filter((s) => s.src.startsWith("https://js.hcaptcha.com/1/api.js"));
  assert.equal(scripts.length, 1);
  assert.equal(scripts[0].src, "https://js.hcaptcha.com/1/api.js?render=explicit&onload=__sShopLoginCaptcha_hcaptcha");

  window.hcaptcha = fakeProvider();
  window.__sShopLoginCaptcha_hcaptcha();
  await settle();
  assert.equal(window.hcaptcha.calls.render.length, 2, "Both waiting widgets render when the script arrives.");
  first.app.unmount();
  second.app.unmount();

  delete window.grecaptcha;
  const blocked = await mount({ provider: "recaptcha", site_key: "6Lsite", sms: true });
  document.head.querySelector("script[src^='https://www.google.com/recaptcha/api.js']").onerror();
  await settle();
  assert.match(blocked.root.querySelector("[role='alert']").textContent, /captcha_unavailable/);
  assert.equal(document.head.querySelector("script[src^='https://www.google.com/recaptcha/api.js']"), null, "A failed script can be tried again.");
  blocked.app.unmount();
});
