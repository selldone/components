import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

// Simulate older browsers without modifying the test runner's built-ins.
const source = readFileSync(
  new URL("./array-copy-polyfill.ts", import.meta.url),
  "utf8",
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
  },
});

function sandbox({ native = false } = {}) {
  const context = vm.createContext({ exports: {} });
  if (!native)
    vm.runInContext(
      "delete Object.hasOwn; delete Array.prototype.toSorted; delete Array.prototype.toReversed;",
      context,
    );
  vm.runInContext(outputText, context);
  return context;
}

test("checks own keys on display options without trusting the object's prototype", () => {
  const context = sandbox();
  const result = vm.runInContext(
    `const options = Object.create({ inherited: 1 });
     options.hasOwnProperty = null;
     options.md = 960;
     const key = Symbol();
     const thresholds = Object.create(null);
     thresholds[key] = 0;
     [Object.hasOwn(options, "md"), Object.hasOwn(options, "inherited"),
      Object.hasOwn(thresholds, key), Object.keys(Object).includes("hasOwn")];`,
    context,
  );
  assert.deepEqual([...result], [true, false, true, false]);
});

test("adds toSorted and toReversed that copy instead of mutating", () => {
  const result = vm.runInContext(
    `const thresholds = { lg: 1280, xs: 0, md: 960 };
     const entries = Object.entries(thresholds);
     const sorted = entries.toSorted((a, b) => a[1] - b[1]).map(([n]) => n);
     const list = [3, 1, 2];
     JSON.stringify({
       sorted,
       defaultOrder: list.toSorted(),
       reversed: list.toReversed(),
       untouched: list,
       holes: [2, , 1].toSorted(),
       enumerable: Object.keys(Array.prototype),
     });`,
    sandbox(),
  );
  assert.deepEqual(JSON.parse(result), {
    sorted: ["xs", "md", "lg"],
    defaultOrder: [1, 2, 3],
    reversed: [2, 1, 3],
    untouched: [3, 1, 2],
    holes: [1, 2, null],
    enumerable: [],
  });
});

test("keeps native implementations when the browser has them", () => {
  const context = sandbox({ native: true });
  assert.equal(
    vm.runInContext("Object.hasOwn.toString().includes('[native code]')", context),
    true,
  );
  assert.equal(
    vm.runInContext(
      "Array.prototype.toSorted.toString().includes('[native code]')",
      context,
    ),
    true,
  );
});
