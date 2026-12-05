import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const service = ts.transpileModule(readFileSync(new URL("./NotificationService.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

function loadService(window) {
  const notifications = [];
  const exports = {};
  vm.runInNewContext(service, {
    exports, window,
    require(name) {
      if (name === "@kyvg/vue3-notification") return { notify: value => notifications.push(value.text) };
      if (name === "lodash-es") return { isString: value => typeof value === "string" };
      if (name.endsWith("/EventBus.ts")) return {};
      throw new Error("Unexpected module: " + name);
    },
  });
  return { errors: notifications, warn: message => exports.default.showLaravelError(message) };
}

test("hiding one document silences only that document until it is restored", () => {
  const tab = Object.assign(new EventTarget(), { $t: key => key });
  const first = loadService(tab);
  const second = loadService(Object.assign(new EventTarget(), { $t: key => key }));
  tab.dispatchEvent(new Event("pagehide"));
  first.warn("Aborted while leaving");
  second.warn("Still here");
  assert.deepEqual(first.errors, []);
  assert.deepEqual(second.errors, ["Still here"]);
  tab.dispatchEvent(new Event("pageshow"));
  first.warn("Restored page");
  assert.deepEqual(first.errors, ["Restored page"]);
});

test("a canceled navigation leaves notifications available without web storage", () => {
  const tab = Object.assign(new EventTarget(), { $t: key => key });
  const client = loadService(tab);
  tab.addEventListener("beforeunload", event => event.preventDefault());
  assert.equal(tab.dispatchEvent(new Event("beforeunload", { cancelable: true })), false);
  client.warn("Unsaved changes");
  assert.deepEqual(client.errors, ["Unsaved changes"]);
});

test("server-side import and Laravel error handling do not require a browser", () => {
  const server = loadService();
  server.warn("Browser unavailable");
  assert.deepEqual(server.errors, []);
});
