import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { compileTemplate, parse } from "@vue/compiler-sfc";
import ts from "typescript";

const filename = new URL("./UDateInput.vue", import.meta.url);
const { descriptor } = parse(readFileSync(filename, "utf8"));
const template = compileTemplate({
  filename: filename.pathname,
  source: descriptor.template.content,
  id: "date-input",
});
assert.deepEqual(template.errors, []);
const script = ts.transpileModule(descriptor.script.content, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

function open(modelValue, locale = "en-US") {
  class LocalDate extends Date {
    toLocaleString(_, options) {
      return super.toLocaleString(locale, options);
    }
  }
  const exports = {};
  vm.runInNewContext(script, { exports, Date: LocalDate, require: () => ({ default: {} }) });
  const component = exports.default;
  const input = { ...component.data(), ...component.methods, modelValue };
  for (const [name, get] of Object.entries(component.computed)) {
    Object.defineProperty(input, name, { get });
  }
  input.showDialog();
  return input;
}

test("local digits and time separators never change the selected instant", () => {
  for (const locale of ["fa-IR", "ar-EG", "fi-FI", "en-US"]) {
    for (const hour of [0, 12, 23]) {
      const date = new Date(2024, 1, 29, hour, 5);
      const input = open(date.toISOString(), locale);
      assert.equal(input.date_time, date.toISOString(), locale);
      input.time = "9:7";
      assert.equal(input.date_time, new Date(2024, 1, 29, 9, 7).toISOString());
      assert.equal(input.time_to_date.toISOString(), input.date_time);
      assert.equal(input.date.getHours(), hour);
    }
  }
});

test("empty or invalid selections stay unset and recover after a valid edit", () => {
  for (const value of [null, "", "invalid", new Date(NaN)]) {
    const input = open(value);
    assert.equal(input.date, null);
    assert.equal(input.date_time, null);
    input.date = new Date(2024, 1, 29);
    for (const time of ["NaN:5", "12:", "24:00", "1:60"]) {
      input.time = time;
      assert.equal(input.date_time, null);
    }
    input.time = "0:0";
    assert.equal(input.date_time, input.date.toISOString());
  }
});
