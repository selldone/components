import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { compileTemplate, parse } from "@vue/compiler-sfc";
import ts from "typescript";
import { isProxy, reactive, markRaw } from "vue";

const file = new URL("./UMapView.vue", import.meta.url);
const { descriptor, errors } = parse(readFileSync(file, "utf8"));
assert.deepEqual(errors, []);
assert.deepEqual(
  compileTemplate({
    source: descriptor.template.content,
    filename: file.pathname,
    id: "map-view",
  }).errors,
  [],
);
const { outputText } = ts.transpileModule(descriptor.script.content, {
  compilerOptions: {
    esModuleInterop: false,
    ignoreDeprecations: "6.0",
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
  },
});

// Drive the real component lifecycle with synthetic dimensions and a local Mapbox stub.
function fixture({ center = null, savedPosition = null, noMap = false } = {}) {
  let timer, observer;
  const created = [];
  const events = [], warnings = [], requests = [];
  class Map {
    constructor(options) {
      this.options = options;
      this.resizeCount = 0;
      this.removed = false;
      created.push(this);
    }
    on() {}
    resize() { this.resizeCount++; }
    remove() { this.removed = true; }
    flyTo(camera) { this.camera = camera; }
  }
  class ResizeObserver {
    constructor(notify) { this.notify = notify; }
    observe(container) { observer = this; this.container = container; }
    disconnect() { this.disconnected = true; }
  }
  const exports = {};
  vm.runInNewContext(outputText, {
    exports,
    window: { ADDRESS_API: { GET_GEO_TO_ADDRESS: () => "/fixture/address" } },
    axios: { get: (url, options) => new Promise((resolve, reject) => requests.push({ url, options, resolve, reject })) },
    ResizeObserver,
    setTimeout(callback, delay) { timer = { callback, delay }; return timer; },
    clearTimeout(handle) { if (handle) handle.cancelled = true; },
    require(path) {
      if (path === "vue") return { markRaw };
      if (path.includes("NotificationService")) return { default: {
        showWarningAlert: (_, message) => warnings.push(message),
      } };
      if (path.endsWith("/MapBox")) return { default: { Map } };
      if (path.endsWith("/SetupService")) {
        return { SetupService: { MapStyle: () => "https://example.test/style", DefaultCountry: () => null } };
      }
      return {};
    },
  });
  const component = exports.default;
  const container = markRaw({ clientWidth: 0, clientHeight: 0 });
  const view = reactive({
    ...component.data(),
    ...component.methods,
    center,
    last_selected_position: savedPosition,
    canSelectAddress: true,
    get hasDestination() { return component.computed.hasDestination.call(this); },
    getCurrentLanguage: () => ({ locale: "en" }),
    $emit: (event, value) => events.push([event, value]),
    $t: key => key,
    zoom: 17,
    noMap,
    delayLoad: 1000,
    hideLocationButtons: true,
    addCurrentToDestinationList() {},
  });
  // Vue template refs hold the actual element outside reactive data.
  view.$refs = markRaw({ mapCanvas: container });
  component.mounted.call(view);
  return {
    view,
    created,
    events, warnings, requests,
    chooseSaved(address) { component.watch.selected_address_from_list.call(view, address); },
    pin(position) {
      view.map_box = markRaw({ getCenter: () => position, remove() {} });
      return view.getAddressStringOfCenter();
    },
    get observer() { return observer; },
    get timer() { return timer; },
    runTimer() { if (timer && !timer.cancelled) timer.callback(); },
    size(width, height) {
      container.clientWidth = width;
      container.clientHeight = height;
      observer.notify();
    },
    updateCenter(value) { component.watch.center.call(view, value); },
    unmount() { component.beforeUnmount.call(view); },
  };
}

test("a new checkout address waits for a visible map and opens at overview zoom", () => {
  const f = fixture();
  assert.equal(f.timer.delay, 1000);
  f.runTimer();
  f.size(0, 0);
  assert.equal(f.created.length, 0);
  f.size(400, 500);
  assert.equal(f.created.length, 1);
  const map = f.created[0];
  assert.equal(map.options.container, f.observer.container);
  assert.equal(map.options.zoom, 2);
  assert.equal(isProxy(f.view.map_box), false);
  f.size(440, 540);
  assert.equal(map.resizeCount, 1);
  f.updateCenter(null);
  assert.equal(map.camera, undefined);
  f.updateCenter({ lng: "36.82", lat: "-1.28" });
  assert.deepEqual(JSON.parse(JSON.stringify(map.camera)), { center: [36.82, -1.28], zoom: 17 });
  f.unmount();
  assert.equal(f.observer.disconnected, true);
  assert.equal(map.removed, true);
});

test("valid saved coordinates keep street zoom, including zero coordinates", () => {
  const f = fixture({ center: { lng: "", lat: 0 }, savedPosition: { lng: 0, lat: 0 } });
  f.runTimer();
  f.size(500, 400);
  assert.equal(f.created[0].options.zoom, 17);
  assert.deepEqual(Array.from(f.created[0].options.center), [0, 0]);
  f.unmount();
});

test("a chosen address suggestion fills the street line, not the full address text", () => {
  const exports = {};
  vm.runInNewContext(outputText, { exports, require: () => ({}) });
  const { onSelectAddress } = exports.default.methods;
  const select = (item) => {
    const view = { centerUpdated() {}, $emit() {} };
    onSelectAddress.call(view, { geometry: { type: "Point", coordinates: [1, 2] }, city: "Sampletown", ...item });
    return view;
  };
  const address = "12 High Street, Sampletown, 60601, United States";
  assert.equal(select({ address, street: "12 High Street" }).address, "12 High Street");
  assert.equal(select({ address, street: "12 High Street" }).city, "Sampletown");
  assert.equal(select({ address: "Sampletown, United States", street: null }).address, "Sampletown, United States");
});

test("closing the dialog before its delay or using manual-address mode creates no map", () => {
  const closing = fixture();
  closing.unmount();
  closing.runTimer();
  assert.equal(closing.observer, undefined);
  assert.equal(closing.created.length, 0);

  const manual = fixture({ noMap: true });
  assert.equal(manual.timer, undefined);
  assert.equal(manual.created.length, 0);
});

test("typing a street does not accept a missing pin or the camera default", () => {
  for (const savedPosition of [null, {}, { lat: "", lng: 1 }, { lat: 91, lng: 2 }]) {
    const f = fixture({ center: { lng: 2, lat: 3 }, savedPosition });
    f.view.address = "Test street";
    let focused = false;
    f.view.$refs.pinSelector = { focus() { focused = true; } };
    f.view.clickSetLocation();
    assert.ok(f.view.show_pin_hint && focused);
    assert.equal(f.view.address, "Test street");
    assert.deepEqual(f.events, []);
    assert.equal(f.requests.length, 0);
    f.unmount();
  }
});

test("manual-only checkout, address book, suggestions and previously selected zero coordinates still submit", () => {
  const zero = { lng: 0, lat: 0 };
  for (const mode of ["manual", "saved", "suggestion", "existing"]) {
    const f = fixture({ noMap: mode === "manual", savedPosition: mode === "existing" ? zero : null });
    f.view.address = "Test street";
    if (mode === "saved") f.chooseSaved({ location: zero, address: "Test street" });
    if (mode === "suggestion") f.view.onSelectAddress({ geometry: { type: "Point", coordinates: [0, 0] }, street: "Test street" });
    f.view.clickSetLocation();
    assert.deepEqual(f.events.slice(-2).map(([event]) => event), ["update:modelValue", "clickSetLocation"]);
    const value = f.events.at(-1)[1];
    assert.equal(value.address, "Test street");
    assert.deepEqual(JSON.parse(JSON.stringify(value.location)), mode === "manual" ? null : zero);
    f.unmount();
  }
});

test("a failed reverse lookup keeps the chosen pin and typed fields and never displays provider details", async () => {
  for (const failure of ["network", "provider", "empty"]) {
    const f = fixture();
    const details = { address: "Test street", city: "Sampletown", country: "US", postal: "12345", details_unit: "4" };
    Object.assign(f.view, details);
    const pending = f.pin({ lat: 0, lng: 0 });
    assert.equal(f.view.loading_address, true);
    assert.equal(f.view.address, details.address);
    assert.equal(f.requests[0].options.params.lat, 0);
    if (failure === "network") f.requests[0].reject(new Error("private provider details"));
    else f.requests[0].resolve({ data: failure === "empty" ? { address: null } : { error: true, error_msg: "private details" } });
    await pending;
    assert.equal(f.view.loading_address, false);
    assert.deepEqual(f.warnings, ["global.map_view.not_found_address"]);
    for (const [field, value] of Object.entries(details)) assert.equal(f.view[field], value);
    assert.equal(f.events.some(([event]) => event === "clickSetLocation"), false);
    f.view.clickSetLocation();
    assert.equal(f.events.at(-1)[1].location.lat, 0);
    assert.equal(f.events.at(-1)[1].address, "Test street");
    f.unmount();
  }
});

test("reverse lookup fills a chosen pin but cannot replace a newer saved address", async () => {
  const f = fixture();
  const pending = f.pin({ lat: 1, lng: 2 });
  f.requests[0].resolve({ data: { address: "Matched street", country: "US" } });
  await pending;
  assert.equal(f.view.address, "Matched street");
  assert.equal(f.view.hasDestination, true);
  const later = f.pin({ lat: 3, lng: 4 });
  f.chooseSaved({ address: "Saved street", location: { lat: 0, lng: 0 } });
  f.requests[1].resolve({ data: { address: "Stale street" } });
  await later;
  assert.equal(f.view.address, "Saved street");
  assert.equal(f.view.last_selected_position.lat, 0);
  assert.deepEqual(f.warnings, []);
  f.unmount();
});
