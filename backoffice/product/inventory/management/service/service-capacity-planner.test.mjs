// Capacity planner helpers: the slot keys, limits and runs shared by the Availability tab and the server.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const transpile = (path) => ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const calendar = {};
vm.runInNewContext(transpile("../../../../../ui/date/service-availability/service-calendar.ts"), { exports: calendar, Date, Intl });
const planner = {};
vm.runInNewContext(transpile("./service-capacity-planner.ts"), { exports: planner, require: () => calendar, Date, Intl, Math, Number, Array, Object });
const plain = (value) => JSON.parse(JSON.stringify(value));

test("slot keys cover a date, or one clock hour as Y-m-d:HH", () => {
  assert.equal(planner.slotKey("2031-01-06"), "2031-01-06");
  assert.equal(planner.slotKey("2031-01-06", 9), "2031-01-06:09");
  assert.equal(planner.slotDate("2031-01-06:24"), "2031-01-06");
  assert.equal(planner.slotHour("2031-01-06:24"), 24);
  assert.equal(planner.slotHour("2031-01-06:24:15"), 24.25);
  assert.equal(planner.slotKey("2031-01-06", 10 + 1 / 3), "2031-01-06:10:20");
  assert.equal(planner.hourLimit({ hourly: 2, overrides: { "2031-01-06:10": 3, "2031-01-06:10:00": 0 } }, "2031-01-06", 10), 0);
  assert.equal(planner.hourLimit({ hourly: 2, overrides: { "2031-01-06:10": 3 } }, "2031-01-06", 10.25), 3);
  assert.equal(planner.slotHour("2031-01-06"), 0);
});

test("a type's limit falls back from hour to date to its capacity, like the server", () => {
  const room = { id: "kayak", title: "Kayak", capacity: 4, overrides: { "2031-01-06": 2, "2031-01-06:10": 0 } };
  assert.equal(planner.roomLimit(room, "2031-01-06", 10), 0);
  assert.equal(planner.roomLimit(room, "2031-01-06", 11), 2);
  assert.equal(planner.roomLimit(room, "2031-01-07", 11), 4);
  assert.equal(planner.roomLimit(room, "2031-01-07"), 4);
});

test("rental opening hours map to the hour slots a rental covers", () => {
  assert.deepEqual(plain(planner.rentalSlots([9, 12])), [10, 11, 12]);
  assert.equal(planner.rentalSlots().length, 24);
  assert.deepEqual(plain(planner.rentalSlots([20, 8])).at(0), 21, "A closing hour before opening falls back to midnight");
});

test("exceptions and blocked dates group into runs of neighbouring slots with one value", () => {
  assert.deepEqual(plain(planner.exceptionRuns({ "2031-01-06": 0, "2031-01-07": 0, "2031-01-08": 3, "2031-01-10": 3 })), [
    { keys: ["2031-01-06", "2031-01-07"], value: 0 },
    { keys: ["2031-01-08"], value: 3 },
    { keys: ["2031-01-10"], value: 3 },
  ]);
  assert.deepEqual(plain(planner.exceptionRuns({ "2031-01-06:10": 0, "2031-01-06:11": 0 })).length, 1);
  assert.deepEqual(plain(planner.dateRuns(["2031-01-31", "2031-02-01", "2031-01-31", "2031-02-03"])), [["2031-01-31", "2031-02-01"], ["2031-02-03"]]);
});

test("shortages list slots where reservations exceed the draft capacity, from today on", () => {
  const capacity = { rooms: [{ id: "std", title: "Standard", capacity: 3, overrides: { "2031-01-07": 1, "2031-01-08": 1 } }] };
  const used = { std: { "2031-01-05": 9, "2031-01-06": 3, "2031-01-07": 2, "2031-01-08": 3 } };
  assert.deepEqual(plain(planner.shortages(capacity, used, "2031-01-06")), [{ room: "std", keys: ["2031-01-07", "2031-01-08"], need: 3 }]);
  assert.deepEqual(plain(planner.shortages({ hourly: 1, overrides: {} }, { "": { "2031-01-06:10": 2 } }, "2031-01-06", true)), [{ room: "", keys: ["2031-01-06:10"], need: 2 }]);
  assert.deepEqual(plain(planner.shortages(null, used, "2031-01-01")), []);
});
