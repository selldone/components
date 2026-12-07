import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { parse, compileTemplate, compileStyleAsync } from "@vue/compiler-sfc";
import ts from "typescript";

const file = new URL("./BBoxesList.vue", import.meta.url);
const drawingFile = new URL("./BBoxDrawing.vue", import.meta.url);
const { descriptor, errors } = parse(readFileSync(file, "utf8"));
assert.deepEqual(errors, []);
const transpile = (source) => ts.transpileModule(source, {
  compilerOptions: { esModuleInterop: false, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const compiled = transpile(descriptor.script.content);
const plain = (value) => JSON.parse(JSON.stringify(value));

// The real drawing math, loaded in this realm.
const drawing = {};
new Function("exports", transpile(readFileSync(new URL("./boxDrawing.ts", import.meta.url), "utf8")))(drawing);

function fixture({ vendor = true, write = true, modern = true } = {}) {
  const calls = [], refreshes = [], permissionCalls = [], notices = [];
  const permissions = { write };
  const api = () => ({
    GET_MY_VENDOR_BOXES: (owner) => `vendor/${owner}/boxes`,
    POST_MY_VENDOR_BOXES_ADD: (owner) => `vendor/${owner}/boxes`,
    PUT_MY_VENDOR_BOXES_EDIT: (owner, id) => `vendor/${owner}/boxes/${id}`,
    DELETE_MY_VENDOR_BOX: (owner, id) => `vendor/${owner}/boxes/${id}`,
    GET_SHOP_BOXES: (owner) => `shop/${owner}/boxes`,
    POST_SHOP_BOXES_ADD: (owner) => `shop/${owner}/boxes`,
    PUT_SHOP_BOXES_EDIT: (owner, id) => `shop/${owner}/boxes/${id}`,
    DELETE_SHOP_BOX: (owner, id) => `shop/${owner}/boxes/${id}`,
  });
  const transport = (method) => (url, payload) => {
    let resolve, reject;
    const result = new Promise((yes, no) => { resolve = yes; reject = no; });
    calls.push({ method, url, payload, resolve: (data) => resolve({ data }), reject });
    return result;
  };
  const exports = {};
  vm.runInNewContext(compiled, {
    exports,
    axios: { get: transport("get"), post: transport("post"), put: transport("put"), delete: transport("delete") },
    window: { API: api(), VAPI: api() },
    require(name) {
      if (name === "lodash-es") return { throttle: (fn) => fn };
      if (name.includes("ShopPermissions")) return { ShopPermissionRegions: { LOGISTIC: { code: "LOGISTIC" } } };
      if (name.includes("vendor_member.model")) return { VendorMemberTypes: { VendorMemberRegionCode: { SHIPPING: "SHIPPING" } } };
      if (name.endsWith("boxDrawing.ts")) return drawing;
      if (name.includes("NotificationService")) return { default: {
        showErrorAlert: (...args) => notices.push(["error", ...args]),
        showSuccessAlert: (...args) => notices.push(["success", ...args]),
        showLaravelError: (...args) => notices.push(["network", ...args]),
      } };
      return { default: {}, ShopOptionsHelper: { GetSizeUnit: () => "in", GetMassUnit: () => "lb" } };
    },
  });
  const component = exports.default;
  const state = {
    ...component.data(), modern,
    $shop: { id: 13 }, $vendor: vendor ? { id: 9 } : null,
    $t: (key, params) => params ? `${key}:${JSON.stringify(params)}` : key,
    $n: (value) => String(value),
    writeVendorAccess(owner, region) {
      permissionCalls.push(["vendor", owner.id, region]);
      return permissions.write;
    },
    writeShopAccess(region) {
      permissionCalls.push(["shop", this.$shop.id, region]);
      return permissions.write;
    },
  };
  for (const [key, method] of Object.entries(component.methods)) state[key] = method.bind(state);
  for (const [key, getter] of Object.entries(component.computed)) Object.defineProperty(state, key, { get: getter.bind(state) });
  const fetchBoxes = state.fetchBoxes;
  state.fetchBoxes = (...args) => refreshes.push(args);
  return { state, component, permissions, calls, refreshes, permissionCalls, notices, fetchBoxes };
}

const sized = (id, name, length, width, height, weight = 1) => ({ id, name, length, width, height, weight });

test("shared box template and the drawing compile", () => {
  for (const [source, filename] of [[descriptor.template.content, file.pathname], [parse(readFileSync(drawingFile, "utf8")).descriptor.template.content, drawingFile.pathname]]) {
    const result = compileTemplate({ source, filename, id: "shared-box-access" });
    assert.deepEqual(result.errors, []);
  }
});

test("scoped styles never compile to a bare app-wide RTL or dark rule", async () => {
  for (const url of [file, drawingFile]) {
    const { descriptor: d } = parse(readFileSync(url, "utf8"));
    for (const style of d.styles) {
      const result = await compileStyleAsync({ source: style.content, filename: url.pathname, id: "data-v-box", scoped: style.scoped, preprocessLang: style.lang });
      assert.deepEqual(result.errors, []);
      assert.doesNotMatch(result.code, /(^|})\s*\.(v-locale--is-rtl|smart-invert)\s*\{/m);
    }
  }
});

test("vendor writes require SHIPPING while shop writes require LOGISTIC", () => {
  const vendor = fixture();
  assert.equal(vendor.state.canManageBoxes, true);
  assert.deepEqual(vendor.permissionCalls.at(-1), ["vendor", 9, "SHIPPING"]);
  const shop = fixture({ vendor: false });
  assert.equal(shop.state.canManageBoxes, true);
  assert.deepEqual(shop.permissionCalls.at(-1), ["shop", 13, "LOGISTIC"]);
  shop.state.$shop = null;
  assert.equal(shop.state.canManageBoxes, false);
});

test("modern lists smallest first by volume; legacy keeps its columns and newest-first order", () => {
  const modern = fixture();
  modern.component.created.call(modern.state);
  assert.deepEqual(plain(modern.state.options.sortBy), [{ key: "volume", order: "asc" }]);
  assert.deepEqual(plain(modern.state.headers.map((h) => h.key)), ["name", "volume", "weight", "actions"]);

  const legacy = fixture({ modern: false });
  legacy.component.created.call(legacy.state);
  assert.deepEqual(plain(legacy.state.options.sortBy), [{ key: "id", order: "desc" }]);
  assert.deepEqual(plain(legacy.state.headers.map((h) => h.key)), ["name", "length", "width", "height", "weight", "actions"]);
});

test("only the modern list asks for the summary, and a stale response is ignored", async () => {
  for (const modern of [true, false]) {
    const { state, calls, fetchBoxes } = fixture({ modern, vendor: false });
    fetchBoxes(1, "volume", false, 10);
    fetchBoxes(1, "volume", false, 10);
    assert.equal(calls[0].url, "shop/13/boxes");
    assert.deepEqual(plain(calls[1].payload.params), {
      offset: 0, limit: 10, sortBy: "volume", sortDesc: false, search: null, ...(modern ? { summary: true } : {}),
    });
    const summary = { count: 2, without_weight: 0, sizes: [sized(1, "A", 1, 1, 1)] };
    calls[0].resolve({ boxes: [sized(9, "Stale", 1, 1, 1)], total: 1, summary: { count: 9 } });
    calls[1].resolve({ boxes: [sized(1, "A", 1, 1, 1)], total: 2, summary });
    await new Promise(setImmediate);
    assert.equal(state.boxes[0].name, "A");
    assert.equal(state.totalItems, 2);
    assert.deepEqual(plain(state.summary), modern ? summary : null);
  }
});

test("read-only contexts cannot open an editor, submit, duplicate or request deletion", () => {
  for (const vendor of [true, false]) {
    const { state, calls } = fixture({ vendor, write: false });
    state.openCreateDialog();
    state.openEditDialog({ id: 4, name: "Fixture" });
    assert.equal(state.dialog, false);
    Object.assign(state, { dialog: true, formOwner: state.ownerKey });
    state.form = { id: 4, name: "Fixture", length: 20, width: 20, height: 10, weight: 1 };
    state.submit();
    state.duplicateBox(sized(4, "Fixture", 20, 20, 10));
    state.removeBox({ id: 4, name: "Fixture" });
    assert.equal(calls.length, 0);
    assert.equal(state.delete_dialog, false);
  }
});

test("a new modern package starts empty; the legacy editor keeps its sample size", () => {
  const modern = fixture();
  modern.state.openCreateDialog();
  assert.deepEqual(plain(modern.state.form), { id: null, name: "", length: null, width: null, height: null, weight: null });
  assert.equal(modern.state.formHasSize, false);
  const legacy = fixture({ modern: false });
  legacy.state.openCreateDialog();
  assert.deepEqual(plain(legacy.state.form), { id: null, name: "", length: 20, width: 20, height: 10, weight: 1 });
});

test("permission loss and owner changes close drafts and prevent stale submissions", () => {
  const { state, component, permissions, calls } = fixture();
  state.openCreateDialog();
  permissions.write = false;
  state.submit();
  assert.equal(calls.length, 0);
  component.watch.canManageBoxes.call(state, false);
  assert.equal(state.dialog, false);
  assert.equal(state.formOwner, null);

  permissions.write = true;
  state.openCreateDialog();
  Object.assign(state.form, { name: "Fixture", length: 1, width: 1, height: 1 });
  state.$vendor = { id: 10 };
  state.submit();
  assert.equal(calls.length, 0);
  state.summary = { count: 1, without_weight: 0, sizes: [] };
  component.watch.ownerKey.call(state);
  assert.equal(state.dialog, false);
  assert.equal(state.formOwner, null);
  assert.equal(state.summary, null, "another owner's sizes are never shown");
});

test("authorized create and update preserve contextual native endpoints and field payloads", async () => {
  for (const vendor of [true, false]) {
    for (const edit of [false, true]) {
      const { state, calls, refreshes } = fixture({ vendor });
      const box = { id: 4, name: "Fixture", length: 20, width: 30, height: 10, weight: 1 };
      if (edit) state.openEditDialog(box);
      else { state.openCreateDialog(); Object.assign(state.form, box); }
      state.submit();
      assert.equal(calls.length, 1);
      assert.equal(calls[0].method, edit ? "put" : "post");
      assert.equal(calls[0].url, `${vendor ? "vendor/9" : "shop/13"}/boxes${edit ? "/4" : ""}`);
      assert.deepEqual(plain(calls[0].payload), { name: "Fixture", length: 20, width: 30, height: 10, weight: 1 });
      calls[0].resolve({ error: false });
      await new Promise(setImmediate);
      assert.equal(state.dialog, false);
      assert.equal(state.busy, false);
      assert.equal(refreshes.length, 1);
    }
  }
});

test("duplicate adds a copy with the same size and weight once, then refreshes", async () => {
  const { state, calls, refreshes, notices } = fixture({ vendor: false });
  state.duplicateBox(sized(4, "Box XS", "20.000", "20.000", "10.000", null));
  state.duplicateBox(sized(4, "Box XS", "20.000", "20.000", "10.000", null));
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "shop/13/boxes");
  assert.deepEqual(plain(calls[0].payload), {
    name: 'transportation_boxes.list.copy_name:{"name":"Box XS"}', length: "20.000", width: "20.000", height: "10.000", weight: null,
  });
  calls[0].resolve({ error: false });
  await new Promise(setImmediate);
  assert.equal(state.busy, false);
  assert.equal(state.busy_duplicate, null);
  assert.equal(refreshes.length, 1);
  assert.equal(notices.at(-1)[0], "success");
});

test("modern removal waits for the dialog and rechecks permission and owner at action time", () => {
  for (const change of ["permission", "owner"]) {
    const { state, permissions, calls } = fixture();
    state.removeBox(sized(4, "Fixture", 1, 1, 1));
    assert.equal(calls.length, 0);
    assert.equal(state.delete_dialog, true);
    assert.equal(state.delete_target.name, "Fixture");
    if (change === "permission") permissions.write = false;
    else state.$vendor = { id: 10 };
    state.confirmDelete();
    assert.equal(calls.length, 0);
  }
});

test("confirmed modern removal sends one native request and keeps failures recoverable", async () => {
  const { state, calls, refreshes } = fixture();
  state.removeBox({ id: 4, name: "Fixture" });
  const pending = state.confirmDelete();
  state.confirmDelete();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "vendor/9/boxes/4");
  calls[0].resolve({ error: true, error_msg: "Fixture failed deletion" });
  await pending;
  assert.equal(state.busy, false);
  assert.equal(state.delete_dialog, false, "a used confirmation closes");
  assert.equal(refreshes.length, 0);
  state.confirmDelete();
  assert.equal(calls.length, 1, "a used confirmation cannot issue another delete");
  state.removeBox({ id: 4, name: "Fixture" });
  state.confirmDelete();
  calls[1].resolve({ error: false });
  await new Promise(setImmediate);
  assert.equal(refreshes.length, 1);
});

test("legacy removal retains its immediate flow with current permission and busy guards", () => {
  const { state, calls, permissions } = fixture({ modern: false });
  permissions.write = false;
  state.removeBox({ id: 4 });
  assert.equal(calls.length, 0);
  permissions.write = true;
  state.removeBox({ id: 4 });
  state.removeBox({ id: 4 });
  assert.equal(calls.length, 1);
  assert.equal(state.delete_dialog, false);
});

test("a completed old-owner write cannot refresh or close the new owner's view", async () => {
  const { state, calls, refreshes, notices } = fixture();
  state.openCreateDialog();
  Object.assign(state.form, { name: "Fixture", length: 1, width: 1, height: 1 });
  state.submit();
  state.$vendor = { id: 10 };
  calls[0].resolve({ error: false });
  await new Promise(setImmediate);
  assert.equal(refreshes.length, 0);
  assert.equal(notices.length, 0);
});

test("the editor places a size among the other packages only when the line-up is complete", () => {
  const { state } = fixture();
  const sizes = [sized(1, "Box XS", 20, 20, 10), sized(2, "Package XL", 20, 30, 10), sized(3, "Bottles", 35.9, 26.7, 32.2)];
  state.summary = { count: 3, without_weight: 0, sizes };
  const rank = (form, edit = false) => {
    Object.assign(state, { editMode: edit, form: { id: form.id ?? null, ...form } });
    return state.formRank?.text;
  };
  assert.equal(rank({ length: 5, width: 5, height: 5 }), 'transportation_boxes.editor.rank_smallest:{"name":"Box XS"}');
  assert.equal(rank({ length: 30, width: 20, height: 10 }), 'transportation_boxes.editor.rank_same:{"name":"Package XL"}');
  assert.equal(rank({ length: 20, width: 25, height: 10 }), 'transportation_boxes.editor.rank_between:{"smaller":"Box XS","larger":"Package XL"}');
  assert.equal(rank({ length: 50, width: 50, height: 50 }), 'transportation_boxes.editor.rank_largest:{"name":"Bottles"}');
  // Editing a package never compares it with itself.
  assert.equal(rank({ id: 1, length: 20, width: 20, height: 10 }, true), 'transportation_boxes.editor.rank_smallest:{"name":"Package XL"}');
  assert.equal(state.formRank.marks.length, 2);
  state.summary = { count: 0, without_weight: 0, sizes: [] };
  assert.equal(rank({ length: 1, width: 1, height: 1 }), "transportation_boxes.editor.rank_first");
  assert.equal(state.formRank.position, "50.0%");
  state.summary = { count: 30, without_weight: 0, sizes };
  assert.equal(rank({ length: 1, width: 1, height: 1 }), undefined, "an incomplete line-up gives no rank");
});

test("the size strip names a single package without a weight and otherwise offers the weight sort", () => {
  const { state } = fixture();
  state.summary = { count: 2, without_weight: 1, sizes: [sized(1, "A", 1, 1, 1), sized(2, "B", 2, 2, 2, null)] };
  assert.equal(state.missingWeightBox.name, "B");
  state.summary = { count: 30, without_weight: 1, sizes: [sized(1, "A", 1, 1, 1)] };
  assert.equal(state.missingWeightBox, null);
  state.options = { page: 3, itemsPerPage: 10, sortBy: [] };
  state.showMissingWeight();
  assert.deepEqual(plain(state.options), { page: 1, itemsPerPage: 10, sortBy: [{ key: "weight", order: "asc" }] });
});

test("box drawing math: one shared scale, order-free sizes and the UCube axis convention", () => {
  assert.equal(drawing.hasBoxSize({ width: "20.000", length: "30", height: 10 }), true);
  assert.equal(drawing.hasBoxSize({ width: 0, length: 30, height: 10 }), false);
  assert.equal(drawing.sameBoxSize({ width: 20, length: 30, height: 10 }, { width: "10.000", length: 20, height: 30 }), true);
  assert.equal(drawing.boxVolume({ width: 20, length: 30, height: 10 }), 6000);

  const boxes = [{ width: 20, length: 20, height: 10 }, { width: 26.7, length: 35.9, height: 32.2 }];
  const scale = drawing.boxScale(boxes, 112, 150);
  for (const box of boxes) {
    const shape = drawing.boxShape(box, scale, 0);
    assert.ok(shape.height <= 113 && shape.width <= 151, "every drawing fits the strip");
  }
  assert.equal(drawing.boxScale([{ width: 0, length: 1, height: 1 }], 10, 10), 0);
  const cube = drawing.boxShape({ width: 10, length: 10, height: 10 }, 1, 0);
  assert.deepEqual(cube.corners.front, [8.66, 20]);
  assert.equal(cube.width, 18);
  assert.equal(cube.height, 20);
});

test("sentences name the store's size unit and fall back to its code", () => {
  const { state } = fixture();
  state.$te = (key) => key === "global.size_unit_name.in";
  assert.equal(state.size_unit_name, "global.size_unit_name.in");
  state.$te = () => false;
  assert.equal(state.size_unit_name, "in");
});
