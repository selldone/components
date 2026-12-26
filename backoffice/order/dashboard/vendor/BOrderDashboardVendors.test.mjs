import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import { parse, compileScript, compileTemplate } from "@vue/compiler-sfc";

// Source checks only: no app boot, no requests.
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const files = {
  list: "./BOrderDashboardVendors.vue",
  row: "./BOrderDashboardVendor.vue",
};

// Both components must compile, including the modern row template.
for (const [name, path] of Object.entries(files)) {
  const { descriptor, errors } = parse(read(path), { filename: path });
  assert.deepEqual(errors, [], `${name}: SFC parses`);
  compileScript(descriptor, { id: name });
  const template = compileTemplate({
    source: descriptor.template.content,
    filename: path,
    id: name,
    scoped: true,
    compilerOptions: { comments: false },
  });
  assert.deepEqual(template.errors, [], `${name}: template compiles`);
}

function dictionary(locale) {
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule(
      read(`../../../../../translate/dashboard/${locale}.ts`),
      {
        compilerOptions: {
          module: ts.ModuleKind.CommonJS,
          target: ts.ScriptTarget.ES2022,
        },
      },
    ).outputText,
    { exports },
  );
  return exports.default.order_vendor.modern;
}

// Every `order_vendor.modern.*` key used by the card exists in EN and FA.
const used = new Set(
  Object.values(files).flatMap((path) =>
    [...read(path).matchAll(/order_vendor\.modern\.([a-z_]+)/g)].map(
      (m) => m[1],
    ),
  ),
);
assert.ok(used.size > 40, "the card reads its copy from order_vendor.modern");

for (const locale of ["en", "fa"]) {
  const messages = dictionary(locale);
  assert.ok(messages, `${locale}: order_vendor.modern exists`);
  for (const key of used) {
    assert.equal(
      typeof messages[key],
      "string",
      `${locale}: order_vendor.modern.${key}`,
    );
    assert.ok(
      messages[key].trim(),
      `${locale}: order_vendor.modern.${key} is not empty`,
    );
  }
  // Plural copy keeps both forms; interpolations survive translation.
  for (const key of ["status_attention", "items_count"]) {
    assert.equal(
      messages[key].split("|").length,
      2,
      `${locale}: ${key} has two plural forms`,
    );
  }
  assert.match(messages.status_sent, /\{sent\}.*\{total\}/);
  assert.match(messages.rejected_title, /\{reason\}/);
  assert.match(messages.vendor_panel_tooltip, /\{name\}/);
}

// The shared check queue does not mean a vendor without a panel has work to do.
const stages = [{ code: "CheckQueue", name: "Review" }, { code: "OrderConfirm", name: "Confirmed" }, { code: "ToCustomer", name: "Done" }];
function vendorComponent(file) {
  const exports = {};
  const script = parse(read(file)).descriptor.script.content;
  const { outputText } = ts.transpileModule(script, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  vm.runInNewContext(outputText, {
    exports,
    require: () => ({
      ProductType: { SERVICE: { code: "SERVICE" } },
      Basket: {
        Status: { Canceled: { code: "Canceled" } },
        PhysicalOrderStates: { CheckQueue: stages[0], SentOrder: { code: "SentOrder" } },
      },
    }),
  });
  return exports.default;
}
const list = vendorComponent(files.list);
const row = vendorComponent(files.row);
for (const [access, delivery_state, label] of [
  [false, "CheckQueue", "Review"],
  [true, "CheckQueue", "order_vendor.modern.waiting"],
  [false, "OrderConfirm", "Confirmed"],
]) {
  const vendorOrder = { vendor: { access }, delivery_state };
  const ctx = { $t: key => key, type: "SERVICE", vendor: vendorOrder.vendor, vendorOrder,
    currentStateName: stages.find(stage => stage.code === delivery_state).name };
  ctx.shopManagedService = row.computed.shopManagedService.call(ctx);
  assert.equal(row.computed.stageLabel.call(ctx), label);
  const group = { ...list.methods, $t: ctx.$t, basket: { type: ctx.type }, vendorOrders: [vendorOrder], states: stages };
  group.isService = list.computed.isService.call(group);
  assert.equal(list.computed.summary.call(group).label, label);
}

// Every order-processing glyph the card asks for exists (a missing name draws nothing).
const iconSource = read("../../icon/BOrderProcessingIcon.vue");
const glyphs = new Set(
  Object.values(files).flatMap((path) =>
    [...read(path).matchAll(/<b-order-processing-icon\b[^>]*>/g)].flatMap(
      (tag) => {
        const [, bound, value] = tag[0].match(/\s(:?)name="([^"]+)"/);
        // Static name="box", or the string literals of a bound :name="a ? 'b' : 'c'".
        return bound
          ? [...value.matchAll(/'([a-z-]+)'/g)].map((m) => m[1])
          : [value];
      },
    ),
  ),
);
assert.ok(
  glyphs.size >= 12,
  "the card draws its icons from BOrderProcessingIcon",
);
for (const glyph of glyphs) {
  assert.match(
    iconSource,
    new RegExp(`\\n  "?${glyph}"?: "M`),
    `BOrderProcessingIcon has "${glyph}"`,
  );
}

// The missing-reason fallback points at a real global key.
assert.match(
  read(files.row),
  /global\.basket_delivery_state\.reject_reason_not_found/,
);
assert.match(
  read("../../../../../translate/global/en.ts"),
  /reject_reason_not_found:/,
);

console.log(`BOrderDashboardVendors: ${used.size} keys checked in en and fa`);
