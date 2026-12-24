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

// ━━━ 🛎️ A service order has four stages: nothing is packed or shipped.
const service = (delivery_state, values = {}) => order(delivery_state, { type: "SERVICE", ...values });
for (const [state, reached, current, next, target] of [
  [undefined, 0, "review", "service_review", "items"],
  ["CheckQueue", 1, "confirmation", "service_review", "items"],
  ["OrderConfirm", 2, "start", "service_ready", "progress"],
  ["PreparingOrder", 3, "finish", "service_active", "progress"],
  ["ToCustomer", 4, null, "service_delivered", null],
]) {
  const progress = vendorOrderProgress(service(state));
  assert.deepEqual([progress.reached, now(progress), progress.done], [reached, current, state === "ToCustomer"], `service ${state}`);
  assert.deepEqual(progress.next, { key: next, target }, `service ${state}: next step`);
  assert.equal(progress.stages.length, 4);
}
assert.deepEqual(
  vendorOrderProgress(service("ToCustomer", { reserved_at: "a", confirmed_at: "b", delivery_at: "d" })).stages.map((stage) => stage.at),
  ["a", "b", null, "d"], "a service records no start date",
);
// A confirmed service waits for the shop's approval; before that the vendor confirms, and a started service goes on.
assert.deepEqual(vendorOrderProgress(service("OrderConfirm"), 1).next, { key: "service_approval", target: "schedule" });
assert.equal(vendorOrderProgress(service("CheckQueue"), 1).next.key, "service_review");
assert.equal(vendorOrderProgress(service("PreparingOrder"), 1).next.key, "service_active");
assert.equal(vendorOrderProgress(order("OrderConfirm"), 1).next.key, "confirmed", "goods never wait for a reservation");
// Unlike goods, a service cannot start before it is paid.
assert.equal(vendorOrderProgress(service("OrderConfirm", { status: "COD" })).next.key, "waiting");
assert.equal(vendorOrderProgress(service("OrderConfirm", { reject: "OutOfStock" }), 1).next.key, "rejected");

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
const stageKeys = ["review", "confirmation", "preparation", "delivery", "delivered", "start", "finish"];
const nextKeys = ["service_review", "service_approval", "service_ready", "service_active", "service_delivered", "review", "confirmed", "ready", "ready_collective", "sent", "sent_collective", "delivered", "waiting", "canceled", "rejected"];
const keys = new Set([
  // A name ending in "_" is a prefix completed at run time; its endings are listed below.
  ...[...source.matchAll(/vendor_fulfillment\.progress\.([a-z_]+)'/g)].map((match) => match[1]).filter((key) => !key.endsWith("_")),
  ...[...source.matchAll(/p \+ "([a-z_]+)"/g)].map((match) => match[1]).filter((key) => !key.endsWith("_")),
  ...stageKeys.map((key) => "stage_" + key),
  ...stageKeys.slice(1).map((key) => "todo_" + key),
  ...["next", "now", "done", "stopped"].map((key) => "eyebrow_" + key),
  ...nextKeys.flatMap((key) => [`next_${key}_title`, `next_${key}_body`]),
  ...["items", "preparation", "delivery", "schedule", "progress"].map((key) => "go_" + key),
  ...["pending", "released", "ask", "confirmed"].map((key) => "schedule_" + key),
]);
assert.ok(keys.size > 50, "the card reads its copy from vendor_fulfillment.progress");
for (const locale of ["en", "fa"]) {
  const messages = dictionary(locale);
  const vendor = messages.vendor_fulfillment;
  for (const key of keys) {
    assert.equal(typeof vendor.progress[key], "string", `${locale}: vendor_fulfillment.progress.${key}`);
    assert.ok(vendor.progress[key].trim(), `${locale}: vendor_fulfillment.progress.${key} is not empty`);
  }
  for (const key of ["products_count", "units_count", "items_adjusted", "schedule_pending", "schedule_ask", "schedule_confirmed", "next_service_approval_many_body"])
    assert.equal(vendor.progress[key].split("|").length, 2, `${locale}: ${key} has two plural forms`);
  for (const key of ["products_count", "units_count", "items_adjusted", "items_unavailable", "schedule_pending", "schedule_ask", "schedule_confirmed", "next_service_approval_many_body"])
    assert.match(vendor.progress[key], /\{n\}/, `${locale}: ${key} keeps its count`);
  assert.match(vendor.progress.next_rejected_body, /\{reason\}/);
  assert.match(vendor.progress.ship_to_warehouse, /\{shop\}/);
  for (const key of ["schedule_pending", "schedule_ask", "next_service_approval_many_body"]) assert.match(vendor.progress[key], /\{total\}/, `${locale}: ${key}`);
  for (const key of ["next_service_approval_body", "next_service_approval_many_body"]) assert.match(vendor.progress[key], /\{shop\}/, `${locale}: ${key}`);
  // Copy the service order shares with its cards.
  assert.match(messages.order_service.services, /\{count\}/);
  assert.match(messages.order_service.progress.sub_finished, /\{date\}/);
  for (const key of ["shop_approves", "confirmed", "held", "released", "ask"]) assert.ok(messages.order_service.schedule.state[key], `${locale}: order_service.schedule.state.${key}`);
  assert.ok(messages.process_center.modern.service_location_title);
  assert.match(vendor.progress.package_items_weight, /\{weight\}/);
  // Page copy outside the card: header status, items status, locked preparation and the cancel dialog.
  for (const key of ["cancellation_pending", "cancel_message", "items_confirmed", "items_needs_confirmation", "preparation_locked", "within_limits", "edit_package"])
    assert.ok(vendor[key]?.trim(), `${locale}: vendor_fulfillment.${key}`);
  assert.match(vendor.cancel_message, /\{shop\}/);
  assert.ok(vendor.delivery.collective_notice.trim(), `${locale}: vendor_fulfillment.delivery.collective_notice`);
}

// ━━━ Every glyph a stage or the next step can draw exists (a missing name draws nothing).
const iconSource = read("../../icon/BOrderProcessingIcon.vue");
for (const glyph of ["basket", "selected", "preparation", "truck", "play", "flag", "check", "ban", "pending", "chevron"])
  assert.match(iconSource, new RegExp(`\\n  "?${glyph}"?: "M`), `BOrderProcessingIcon has "${glyph}"`);

console.log(`BOrderVendorProgress: stage logic, SFC compile and ${keys.size} keys in en and fa passed.`);
