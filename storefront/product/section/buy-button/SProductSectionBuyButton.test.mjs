import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { compileTemplate, parse } from "@vue/compiler-sfc";
import ts from "typescript";

const file = new URL("./SProductSectionBuyButton.vue", import.meta.url);
const { descriptor } = parse(readFileSync(file, "utf8"));
const script = ts.transpileModule(descriptor.script.content, {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;

function buyer(product, basket) {
  const requests = [];
  const errors = [];
  const exports = {};
  vm.runInNewContext(script, {
    exports,
    require: () => ({
      showErrorAlert: (_, error) => errors.push(error),
      showLaravelError: (error) => { throw error; },
    }),
    window: { XAPI: { POST_SET_MY_LOCATION: () => "my-location" } },
    axios: {
      async post(url, params) {
        requests.push({ url, ...params });
        if (params.country === "CA") return { data: { error: true, error_msg: "Try again" } };
        return {
          data: {
            basket: { receiver_info: {
              country: params.country,
              postal: params.postal,
              state_code: params.state_code,
            } },
          },
        };
      },
    },
  });
  const component = exports.default;
  const state = {
    ...component.data(),
    $shop: { name: "test-shop" },
    $product: product,
    getBasket: () => basket,
    setBasket: (updated) => { basket = updated; },
  };
  for (const [name, method] of Object.entries(component.methods)) {
    state[name] = method.bind(state);
  }
  for (const [name, getter] of Object.entries(component.computed)) {
    Object.defineProperty(state, name, { get: getter.bind(state) });
  }
  state.init();
  return { state, requests, errors };
}

const settle = () => new Promise(setImmediate);

test("the product buy template compiles", () => {
  const template = compileTemplate({
    source: descriptor.template.content,
    filename: file.pathname,
    id: "product-buy-location",
    transformAssetUrls: { includeAbsolute: true },
  });
  assert.deepEqual(template.errors, []);
  const buttons = descriptor.template.content.match(/<s-shop-buy-button\s[^>]*\/>/g);
  assert.equal(buttons.length, 2);
  for (const button of buttons) assert.match(button, /:prepare-service-inputs="prepareServiceInputs"/);
});

test("a state and ZIP rule require both values and retain leading zeros in the saved location", async () => {
  const { state, requests, errors } = buyer({
    type: "FILE",
    location_rules: [
      { effect: "include", country: "US", kind: "range", value: "08000", end: "08999" },
      { effect: "exclude", country: "US", kind: "state", value: "WA" },
    ],
  });

  state.changeLocationCountry("US");
  state.selected_postal = "08002";
  state.confirmLocation();
  assert.equal(requests.length, 0);

  state.selected_state = "NJ";
  state.confirmLocation();
  assert.equal(state.is_available_location, false);
  await settle();
  assert.deepEqual(requests[0], {
    url: "my-location", country: "US", postal: "08002", state_code: "NJ",
  });
  assert.equal(state.is_available_location, true);

  state.changeLocationCountry("CA");
  assert.equal(state.selected_postal, null);
  assert.equal(state.selected_state, null);
  assert.equal(state.is_available_location, false);
  state.confirmLocation();
  await settle();
  assert.deepEqual(requests[1], { url: "my-location", country: "CA" });
  assert.deepEqual(errors, ["Try again"]);
  assert.equal(state.is_available_location, false);
});

test("a legacy list still offers exact ZIPs and submits numeric saved ZIPs as text", async () => {
  const { state, requests } = buyer({ type: "FILE", locations: { US: ["08002", 90210] } });

  state.selected_postal = state.legacy_postal_codes[1];
  state.setMyLocation();
  await settle();
  assert.deepEqual(requests[0], { url: "my-location", country: "US", postal: "90210" });
  assert.equal(state.is_available_location, true);
});
