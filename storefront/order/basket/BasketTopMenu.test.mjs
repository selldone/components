import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { compileStyle, parse } from "@vue/compiler-sfc";
import { JSDOM } from "jsdom";
import ts from "typescript";

test("the drawer opens a preloaded service basket and keeps checkout inside it", async () => {
  const filename = "BasketTopMenu.vue";
  const { descriptor, errors } = parse(readFileSync(new URL(filename, import.meta.url), "utf8"), { filename });
  assert.deepEqual(errors, []);
  const style = compileStyle({ filename, source: descriptor.styles[0].content, preprocessLang: "scss", id: "drawer" });
  assert.deepEqual(style.errors, []);
  const dom = new JSDOM(`<style>${style.code}</style><div id="drawer" style="transform: translateX(0)"></div>`);
  for (const key of ["window", "document", "Element", "HTMLElement", "SVGElement", "Node"]) globalThis[key] = dom.window[key];
  const { createApp, h, nextTick, reactive } = await import("vue");
  const script = ts.transpileModule(descriptor.script.content, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  const ProductType = { PHYSICAL: { code: "PHYSICAL" }, SERVICE: { code: "SERVICE" } };
  new Function("exports", "require", script)(exports, () => ({ ProductType }));
  const { data, computed, watch, methods } = exports.default;
  const baskets = reactive({ SERVICE: { items: [{ id: 1, count: 1 }] } });
  const route = reactive({ name: "product", params: { type: "SERVICE" } });
  const events = [];
  const app = createApp({
    template: descriptor.template.content,
    emits: ["close"],
    data, computed, watch,
    methods: { ...methods, getBasket: type => baskets[type], getBasketItemPrice: () => 10 },
  }, { onClose: () => events.push("closed") });
  app.config.globalProperties.$t = key => key;
  window.$storefront = { routes: { BASKET_PAGE: "cart" } };
  app.config.globalProperties.window = window;
  app.config.globalProperties.$route = route;
  app.config.globalProperties.$router = { push: route => events.push(route) };
  for (const tag of ["v-scale-transition", "v-icon", "u-price", "u-button-circle", "flag", "s-shop-basket-item"])
    app.component(tag, () => null);
  app.component("s-widget-buttons", {
    props: { autoFixedPosition: Boolean },
    render() {
      // Viewport offsets cannot position fixed controls inside a transformed drawer.
      assert.equal(this.autoFixedPosition, false);
      return h("div", this.$slots.default());
    },
  });
  app.component("v-btn", (_, { slots }) => h("button", slots.default()));
  const vm = app.mount("#drawer");
  assert.equal(vm.type, "SERVICE");
  assert.equal(document.querySelector(".no-data"), null);
  baskets.PHYSICAL = { items: [{ id: 2, count: 1 }] };
  await nextTick();
  assert.equal(vm.type, "SERVICE");
  const checkout = document.querySelector(".basket-checkout");
  assert.equal(window.getComputedStyle(checkout).position, "sticky");
  assert.equal(window.getComputedStyle(checkout).bottom, "0px");
  checkout.querySelector("button").click();
  assert.deepEqual(events, [{ name: "cart", params: { type: "SERVICE" } }, "closed"]);
  route.name = "cart";
  await nextTick();
  assert.equal(document.querySelector(".basket-checkout"), null);
  baskets.SERVICE.items = [];
  await nextTick();
  assert.equal(vm.type, "PHYSICAL");
  baskets.PHYSICAL.items = [];
  await nextTick();
  assert.ok(document.querySelector(".no-data"));
  baskets.SERVICE.items = [{ id: 3, count: 1 }];
  await nextTick();
  assert.equal(vm.type, "SERVICE");
  app.unmount();
  dom.window.close();
});
