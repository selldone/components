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
