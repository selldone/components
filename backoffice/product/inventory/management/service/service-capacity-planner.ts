/*
 * Copyright (c) 2026. Selldone® Business OS™
 *
 * Author: M.Pajuhaan
 * Web: https://selldone.com
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 *
 * All rights reserved. In the weave of time, where traditions and innovations intermingle, this content was crafted.
 * From the essence of thought, through the corridors of creativity, each word, and sentiment has been molded.
 * Not just to exist, but to inspire. Like an artist's stroke or a sculptor's chisel, every nuance is deliberate.
 * Our journey is not just about reaching a destination, but about creating a masterpiece.
 * Tread carefully, for you're treading on dreams.
 */

/*
 * Capacity planner helpers for the service Availability tab.
 *
 * Slot keys match the server (ServiceCapacity): `Y-m-d` is a whole date and `Y-m-d:HH` (01–24) one clock hour.
 * A rental slot h covers the hour h-1 to h. An appointment slot is named by its start hour, and 24 is midnight,
 * the first hour of its date.
 */
import { addServiceDays } from "../../../../../ui/date/service-availability/service-calendar";

export type OverrideMap = Record<string, number>;
export type RoomType = { id: string; title: string; capacity: number | string; price?: number | string; overrides?: OverrideMap };
export type Capacity = { approval?: "manual" | "automatic"; rooms?: RoomType[]; hourly?: number | string; overrides?: OverrideMap };
/** Reserved units per type (`""` for appointment hours) and slot key, as the calendar endpoint returns them. */
export type UsedMap = Record<string, Record<string, number>>;
export type CellKind = "free" | "part" | "busy" | "full" | "closed";

export const MAX_TYPES = 24;
export const MAX_UNITS = 10000;
export const MAX_EXCEPTIONS = 500;
/** The calendar endpoint answers at most 62 dates per request. */
export const MAX_CALENDAR_DAYS = 62;
export const TIMELINE_DAYS = 28;

// Types are always named next to their marker, so the color is never the only cue.
const TYPE_COLORS = ["#2a78d6", "#eb6834", "#1baf7a", "#9342c1", "#d4a106", "#0f9fb5", "#d6457a", "#6b7a8c"];
export const typeColor = (index: number) => TYPE_COLORS[index % TYPE_COLORS.length];

export const slotKey = (date: string, hour = 0, exact = false) => {
  if (!hour) return date;
  const key = `${date}:${String(Math.floor(hour)).padStart(2, "0")}`;
  const minute = Math.round(hour * 60) % 60;
  return minute || exact ? `${key}:${String(minute).padStart(2, "0")}` : key;
};
export const slotDate = (key: string) => key.slice(0, 10);
export const slotHour = (key: string) => (key.length > 10 ? Number(key.slice(11, 13)) + Number(key.slice(14)) / 60 : 0);
/** Clock order of an appointment start hour: midnight (24) comes first. */
export const hourOrder = (hour: number, appointment = false) => (appointment ? hour % 24 : hour);

const units = (value: unknown) => {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : 0;
};

/** The limit of one type on a date, or in one clock hour of it: an hour exception wins over its date. */
export function roomLimit(room: RoomType, date: string, hour = 0): number {
  const overrides = room.overrides ?? {};
  return units((hour ? overrides[slotKey(date, hour)] : undefined) ?? overrides[date] ?? room.capacity);
}

export function hourLimit(capacity: Capacity, date: string, hour: number): number {
  return units(capacity.overrides?.[slotKey(date, hour, true)] ?? capacity.overrides?.[slotKey(date, Math.floor(hour))] ?? capacity.hourly);
}

/** Opening hours `[open, close]` offer the rental slots open+1 … close. */
export function rentalSlots(hours?: unknown): number[] {
  const [open, close] = Array.isArray(hours) ? hours : [];
  const first = Number.isInteger(open) && open >= 0 && open < 24 ? open : 0;
  const last = Number.isInteger(close) && close > first && close <= 24 ? close : 24;
  return Array.from({ length: last - first }, (_, index) => first + index + 1);
}

export function cellKind(limit: number, left: number): CellKind {
  if (limit <= 0) return "closed";
  if (left <= 0) return "full";
  const share = (limit - left) / limit;
  return share >= 0.5 ? "busy" : share > 0 ? "part" : "free";
}

function sortedKeys(keys: string[], appointment: boolean) {
  return [...keys].sort((first, second) => slotDate(first).localeCompare(slotDate(second)) ||
    hourOrder(slotHour(first), appointment) - hourOrder(slotHour(second), appointment));
}

function adjacent(previous: string, key: string, appointment: boolean) {
  if (key.length === 10) return previous.length === 10 && addServiceDays(previous, 1) === key;
  return previous.length > 10 && slotDate(previous) === slotDate(key) &&
    hourOrder(slotHour(previous), appointment) + 1 === hourOrder(slotHour(key), appointment);
}

/** Exceptions grouped into runs of one value: consecutive dates, or consecutive hours of one date. */
export function exceptionRuns(overrides: OverrideMap = {}, appointment = false) {
  const runs: { keys: string[]; value: number }[] = [];
  for (const key of sortedKeys(Object.keys(overrides), appointment)) {
    const run = runs.at(-1);
    if (run && run.value === overrides[key] && adjacent(run.keys.at(-1)!, key, appointment)) run.keys.push(key);
    else runs.push({ keys: [key], value: overrides[key] });
  }
  return runs;
}

/** Sorted runs of consecutive dates. */
export function dateRuns(dates: string[]) {
  const runs: string[][] = [];
  for (const date of [...new Set(dates)].sort()) {
    const run = runs.at(-1);
    if (run && addServiceDays(run.at(-1)!, 1) === date) run.push(date);
    else runs.push([date]);
  }
  return runs;
}

/**
 * Upcoming slots whose draft limit is below the units already reserved, grouped per type into runs.
 * A removed type keeps its reservations, so each of its reserved slots is a shortage.
 */
export function shortages(capacity: Capacity | null, used: UsedMap, from: string, appointment = false) {
  const result: { room: string; keys: string[]; need: number }[] = [];
  if (!capacity) return result;
  for (const [room, slots] of Object.entries(used ?? {})) {
    const type = Array.isArray(capacity.rooms) ? capacity.rooms.find((value) => value.id === room) : null;
    if (Array.isArray(capacity.rooms) ? room === "" : room !== "") continue;
    const short = Object.entries(slots ?? {}).filter(([key, quantity]) => {
      if (slotDate(key) < from || !(quantity > 0)) return false;
      const limit = room === "" ? hourLimit(capacity, slotDate(key), slotHour(key)) : type ? roomLimit(type, slotDate(key), slotHour(key)) : 0;
      return limit < quantity;
    });
    const keys = sortedKeys(short.map(([key]) => key), appointment);
    for (const key of keys) {
      const run = result.at(-1);
      if (run?.room === room && adjacent(run.keys.at(-1)!, key, appointment)) run.keys.push(key);
      else result.push({ room, keys: [key], need: 0 });
      result.at(-1)!.need = Math.max(result.at(-1)!.need, slots[key]);
    }
  }
  return result;
}
