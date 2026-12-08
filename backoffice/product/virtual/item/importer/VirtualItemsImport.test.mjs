import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

// Rules shared by the importer, its spreadsheet and the legacy bulk mode (mirror the bulk add request checks).
const source = readFileSync(new URL("./VirtualItemsImport.ts", import.meta.url), "utf8");
const result = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }, reportDiagnostics: true });
assert.deepEqual(result.diagnostics, []);
const helpers = {};
vm.runInNewContext(result.outputText, { exports: helpers });
const plain = (value) => JSON.parse(JSON.stringify(value));

const outputs = [
  { name: "license_key", title: "License key", type: null },
  { name: "edition", title: "Edition", type: "select", selects: ["Standard", "Pro"] },
  { name: "activation", title: "Activation steps", type: "note" },
];

test("batches stay at 20 rows, as the legacy bulk mode sent them", () => {
  assert.equal(helpers.BATCH_SIZE, 20);
});

test("the output form must have fields, and every field a name", () => {
  assert.equal(helpers.outputFormProblem(outputs), null);
  assert.equal(helpers.outputFormProblem([]), "empty");
  assert.equal(helpers.outputFormProblem(null), "empty");
  assert.equal(helpers.outputFormProblem([...outputs, { name: "", title: "Unnamed" }]), "nameless");
});

test("every named output is a required column, notes included, matched exactly", () => {
  assert.deepEqual(plain(helpers.requiredColumns(outputs)), ["license_key", "edition", "activation"]);
  assert.deepEqual(plain(helpers.requiredColumns([{ name: "" }, { name: "key" }])), ["key"]);
  assert.deepEqual(plain(helpers.missingColumns(outputs, ["license_key", "edition", "activation", "extra"])), []);
  assert.deepEqual(plain(helpers.missingColumns(outputs, ["License_Key", "edition"])), ["license_key", "activation"]);
  assert.deepEqual(plain(helpers.missingColumns(outputs, null)), ["license_key", "edition", "activation"]);
});

test("a row is blank only when no cell has text", () => {
  assert.equal(helpers.isBlankRow(["", "  ", null]), true);
  assert.equal(helpers.isBlankRow([""]), true);
  assert.equal(helpers.isBlankRow([]), true);
  assert.equal(helpers.isBlankRow(undefined), true);
  assert.equal(helpers.isBlankRow(["", "Pro"]), false);
  assert.equal(helpers.isBlankRow([0]), false);
});

test("the template has every checked column and three sample rows", () => {
  const lines = helpers.templateCsv(outputs).split("\n");
  assert.deepEqual(lines, [
    "license_key,edition,activation",
    "sample_value,Standard,sample_value",
    "sample_value,Standard,sample_value",
    "sample_value,Standard,sample_value",
  ]);
  // Names with commas or quotes stay one CSV cell.
  assert.equal(helpers.templateCsv([{ name: 'key, "main"' }]).split("\n")[0], '"key, ""main"""');
  assert.equal(helpers.templateCsv([]), "\n\n\n");
});

test("server row errors get their row in the whole file", () => {
  assert.deepEqual(plain(helpers.parseRowError("3 | Product ID:- | Variant ID:- | Error:Undefined array key 1", 20)), { row: 23, message: "Undefined array key 1", short_row: true });
  assert.deepEqual(plain(helpers.parseRowError("1 | Product ID:- | Variant ID:- | Error: Value is too long")), { row: 1, message: "Value is too long", short_row: false });
  assert.deepEqual(plain(helpers.parseRowError("Something else")), { row: null, message: "Something else", short_row: false });
  assert.deepEqual(plain(helpers.parseRowError(null)), { row: null, message: "", short_row: false });
});
