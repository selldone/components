import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import { parse, compileScript, compileTemplate } from "@vue/compiler-sfc";
import { vendorOrderProgress } from "./VendorOrderProgress.ts";

// Source checks only: no app boot, no requests.
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

// ━━━ 🚚 Stage logic: the delivery state names the last finished stage.
const order = (delivery_state, values = {}) => ({ status: "Payed", delivery_state, ...values });
const states = (progress) => progress.stages.map((stage) => stage.state);
const now = (progress) => progress.stages.find((stage) => stage.state === "now")?.key ?? null;

for (const [state, reached, current, next, target] of [
  [undefined, 0, "review", "review", "items"],
  ["CheckQueue", 1, "confirmation", "review", "items"],
  ["OrderConfirm", 2, "preparation", "confirmed", "preparation"],
  ["PreparingOrder", 3, "delivery", "ready", "delivery"],
  ["SentOrder", 4, "delivered", "sent", "delivery"],
  ["ToCustomer", 5, null, "delivered", null],
]) {
  const progress = vendorOrderProgress(order(state));
  assert.equal(progress.reached, reached, `${state}: finished stages`);
  assert.equal(now(progress), current, `${state}: current stage`);
  assert.deepEqual(progress.next, { key: next, target }, `${state}: next step`);
  assert.equal(states(progress).filter((value) => value === "done").length, reached);
  assert.equal(progress.done, state === "ToCustomer");
  assert.equal(progress.stopped, false);
}

// The line after a stage takes the state of the stage it leads to; the last stage has none.
assert.deepEqual(vendorOrderProgress(order("OrderConfirm")).stages.map((stage) => stage.after), ["done", "now", "todo", "todo", null]);

// Only a finished stage shows its recorded date, and preparation records none.
const dated = vendorOrderProgress(order("SentOrder", { reserved_at: "a", confirmed_at: "b", send_at: "c", delivery_at: "d" }));
assert.deepEqual(dated.stages.map((stage) => stage.at), ["a", "b", null, "c", null]);

// A pending cancellation stops the order where it stands; a canceled order outranks it.
const rejected = vendorOrderProgress(order("OrderConfirm", { reject: "OutOfStock" }));
assert.deepEqual([rejected.rejected, rejected.stopped, rejected.next.key, now(rejected)], [true, true, "rejected", "preparation"]);
const canceled = vendorOrderProgress(order("OrderConfirm", { status: "Canceled", reject: "OutOfStock" }));
assert.deepEqual([canceled.canceled, canceled.rejected, canceled.stopped, canceled.next.key], [true, false, true, "canceled"]);
assert.equal(vendorOrderProgress(order("ToCustomer", { reject: "OutOfStock" })).done, false);

// An unpaid order waits for payment; cash on delivery does not.
assert.deepEqual(vendorOrderProgress(order("CheckQueue", { status: "Reserved" })).next, { key: "waiting", target: null });
assert.equal(vendorOrderProgress(order("CheckQueue", { status: "COD" })).waiting, false);
assert.equal(vendorOrderProgress(null).reached, 0);

// ━━━ The card compiles.
const source = read("./BOrderVendorProgress.vue");
const { descriptor, errors } = parse(source, { filename: "BOrderVendorProgress.vue" });
assert.deepEqual(errors, [], "SFC parses");
compileScript(descriptor, { id: "progress" });
const template = compileTemplate({ source: descriptor.template.content, filename: "BOrderVendorProgress.vue", id: "progress", scoped: true });
assert.deepEqual(template.errors, [], "template compiles");

// ━━━ Every key the card can ask for exists in EN and FA, with its plural forms and placeholders.
function dictionary(locale) {
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule(read(`../../../../../translate/dashboard/${locale}.ts`), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    { exports },
  );
  return exports.default;
}
const stageKeys = ["review", "confirmation", "preparation", "delivery", "delivered"];
const nextKeys = ["review", "confirmed", "ready", "ready_collective", "sent", "sent_collective", "delivered", "waiting", "canceled", "rejected"];
const keys = new Set([
  // A name ending in "_" is a prefix completed at run time; its endings are listed below.
  ...[...source.matchAll(/vendor_fulfillment\.progress\.([a-z_]+)'/g)].map((match) => match[1]).filter((key) => !key.endsWith("_")),
  ...[...source.matchAll(/p \+ "([a-z_]+)"/g)].map((match) => match[1]),
  ...stageKeys.map((key) => "stage_" + key),
  ...stageKeys.slice(1).map((key) => "todo_" + key),
  ...["next", "now", "done", "stopped"].map((key) => "eyebrow_" + key),
  ...nextKeys.flatMap((key) => [`next_${key}_title`, `next_${key}_body`]),
  ...["items", "preparation", "delivery"].map((key) => "go_" + key),
]);
assert.ok(keys.size > 50, "the card reads its copy from vendor_fulfillment.progress");
for (const locale of ["en", "fa"]) {
  const vendor = dictionary(locale).vendor_fulfillment;
  for (const key of keys) {
    assert.equal(typeof vendor.progress[key], "string", `${locale}: vendor_fulfillment.progress.${key}`);
    assert.ok(vendor.progress[key].trim(), `${locale}: vendor_fulfillment.progress.${key} is not empty`);
  }
  for (const key of ["products_count", "units_count", "items_adjusted"])
    assert.equal(vendor.progress[key].split("|").length, 2, `${locale}: ${key} has two plural forms`);
  for (const key of ["products_count", "units_count", "items_adjusted", "items_unavailable"])
    assert.match(vendor.progress[key], /\{n\}/, `${locale}: ${key} keeps its count`);
  assert.match(vendor.progress.next_rejected_body, /\{reason\}/);
  assert.match(vendor.progress.ship_to_warehouse, /\{shop\}/);
  assert.match(vendor.progress.package_items_weight, /\{weight\}/);
  // Page copy outside the card: header status, items status, locked preparation and the cancel dialog.
  for (const key of ["cancellation_pending", "cancel_message", "items_confirmed", "items_needs_confirmation", "preparation_locked", "within_limits", "edit_package"])
    assert.ok(vendor[key]?.trim(), `${locale}: vendor_fulfillment.${key}`);
  assert.match(vendor.cancel_message, /\{shop\}/);
  assert.ok(vendor.delivery.collective_notice.trim(), `${locale}: vendor_fulfillment.delivery.collective_notice`);
}

// ━━━ Every glyph a stage or the next step can draw exists (a missing name draws nothing).
const iconSource = read("../../icon/BOrderProcessingIcon.vue");
for (const glyph of ["basket", "selected", "preparation", "truck", "check", "ban", "pending", "chevron"])
  assert.match(iconSource, new RegExp(`\\n  "?${glyph}"?: "M`), `BOrderProcessingIcon has "${glyph}"`);

console.log(`BOrderVendorProgress: stage logic, SFC compile and ${keys.size} keys in en and fa passed.`);
