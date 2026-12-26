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

/** Text summaries of the service workspace: what a configuration draft changes, and what Availability manages. */
import { ServiceTypes } from "@selldone/core-js/enums/product/ServiceTypes";
import { getServiceTimezone } from "../../../../../storefront/product/service/service-appointment";

type Translate = (key: string, values?: Record<string, unknown> | number, plural?: number) => string;
type Outputs = Record<string, any>;

const same = (first: unknown, second: unknown) => JSON.stringify(first ?? null) === JSON.stringify(second ?? null);
const refined = (t: Translate, key: string, values: Record<string, unknown> = {}, plural?: number) =>
  plural === undefined ? t(`service_design.refined.${key}`, values) : t(`service_design.refined.${key}`, values, plural);

/** "Check-in time, 1 task added": the settings a configuration draft changes, in reading order. */
export function configurationChanges(saved: Outputs, draft: Outputs, t: Translate): string {
  if (saved.type !== draft.type) return refined(t, "config.change_model");
  const parts: string[] = [];
  const rental = draft.type === "RENTAL";
  if (!same(saved.timezone || null, draft.timezone || null)) parts.push(refined(t, "timezone"));
  for (const key of ["slot_minutes", "min_notice_minutes", "max_days_ahead"]) {
    if (!same(saved[key], draft[key])) parts.push(refined(t, key));
  }
  for (const field of ["checkin", "checkout"]) {
    if (!same(saved[field], draft[field])) parts.push(refined(t, rental ? (field === "checkin" ? "pickup" : "return") : field));
  }
  if (rental && !same(saved.rental, draft.rental)) {
    const before = saved.rental ?? {};
    const after = draft.rental ?? {};
    if ((before.unit ?? "day") !== (after.unit ?? "day")) parts.push(refined(t, "rental.unit"));
    if (!same(before.hours, after.hours)) parts.push(refined(t, "rental.opening_hours"));
    if (!same(before.min, after.min)) parts.push(refined(t, "config.change_min"));
    if (!same(before.max, after.max)) parts.push(refined(t, "config.change_max"));
    if (!same(before.deposit, after.deposit)) parts.push(refined(t, "rental.deposit"));
    const added = (after.locations?.length ?? 0) - (before.locations?.length ?? 0);
    if (added) parts.push(refined(t, added > 0 ? "config.change_locations_added" : "config.change_locations_removed", { count: Math.abs(added) }, Math.abs(added)));
    else if (!same(before.locations, after.locations)) parts.push(refined(t, "rental.locations"));
  }
  if ((saved.capacity?.approval ?? "manual") !== (draft.capacity?.approval ?? "manual")) parts.push(refined(t, "config.change_confirmation"));
  if (!same(saved.tasks, draft.tasks)) {
    const added = (draft.tasks?.length ?? 0) - (saved.tasks?.length ?? 0);
    if (added) parts.push(refined(t, added > 0 ? "config.change_tasks_added" : "config.change_tasks_removed", { count: Math.abs(added) }, Math.abs(added)));
    else parts.push(refined(t, "delivery_checklist"));
  }
  if (!same(saved.subscription ?? saved.days, draft.subscription ?? draft.days) && ServiceTypes[draft.type]?.form.includes("subscription")) {
    parts.push(refined(t, "config.duration"));
  }
  if (!same(saved.charge, draft.charge)) parts.push(refined(t, "initial_credit"));
  return parts.join(refined(t, "planner.comma"));
}

/** What the price of a customer preview is per: bookings by night, rentals by day or hour; other models charge once. */
export function priceUnit(outputs: Outputs | null | undefined): "night" | "day" | "hour" | null {
  if (outputs?.type === "BOOKING") return "night";
  if (outputs?.type === "RENTAL") return outputs.rental?.unit === "hour" ? "hour" : "day";
  return null;
}

export type ManagedLink = { key: string; icon: string; title: string; value: string; target: string };

/** The rows of "Managed in Availability", from the saved service. */
export function managedLinks(
  product: Record<string, any>,
  { t, n, today }: { t: Translate; n: (value: number) => string; today: string },
): ManagedLink[] {
  const outputs: Outputs = product.outputs ?? {};
  const form: string[] = ServiceTypes[outputs.type]?.form ?? [];
  const capacity = outputs.capacity;
  const rental = outputs.type === "RENTAL";
  const hourly = rental && outputs.rental?.unit === "hour";
  const word = form.includes("booking") ? (rental ? "items" : "rooms") : form.includes("reserve") ? "places" : "";
  const quantity = product.quantity == null ? "—"
    : `${n(Number(product.quantity))} ${product.unit || (word ? refined(t, `planner.unit_${word}`) : refined(t, "units"))}`;
  const stock = (title: string): ManagedLink => ({ key: "quantity", icon: "inventory_2", title, value: quantity, target: "quantity" });
  const upcomingBlocked = Array.isArray(outputs.disabled) ? outputs.disabled.filter((date) => typeof date === "string" && date.slice(0, 10) >= today).length : 0;
  const blocked: ManagedLink = {
    key: "blocked", icon: "lock", title: refined(t, "availability.blocked_dates"),
    value: upcomingBlocked ? refined(t, "config.link_upcoming", { count: n(upcomingBlocked) }, upcomingBlocked) : refined(t, "config.link_none"),
    target: "calendar",
  };

  if (form.includes("booking")) {
    const rooms = Array.isArray(capacity?.rooms) ? capacity.rooms : null;
    const units = rooms?.reduce((sum: number, room: any) => sum + (Number(room?.capacity) || 0), 0) ?? 0;
    const unit = hourly ? "hour" : rental ? "day" : "night";
    const links: ManagedLink[] = [{
      key: "types",
      icon: rental ? (hourly ? "kayaking" : "pedal_bike") : "king_bed",
      title: refined(t, rental ? "config.link_rental_types" : "config.link_room_types"),
      value: rooms
        ? `${refined(t, "config.types_count", { count: n(rooms.length) }, rooms.length)} · ${refined(t, `config.units_${unit}`, { count: n(units) }, units)}`
        : refined(t, "config.link_not_tracked"),
      target: "capacity",
    }];
    if (hourly) links.push({ key: "hours", icon: "schedule", title: refined(t, "config.link_hour_by_hour"), value: refined(t, rooms ? "config.link_from_saved" : "config.link_not_tracked"), target: "calendar" });
    links.push(blocked);
    if (!hourly) links.push(stock(refined(t, rooms ? "config.link_order_limit" : "availability.quantity")));
    return links;
  }
  if (form.includes("reserve")) {
    const hours = Object.values(outputs.days && typeof outputs.days === "object" ? outputs.days : {})
      .reduce((sum: number, value) => sum + (Array.isArray(value) ? value.length : 0), 0);
    const weekly: ManagedLink = { key: "weekly", icon: "schedule", title: refined(t, "availability.weekly_hours"), value: refined(t, "planner.weekly_count", { count: n(hours) }, hours), target: "weekly" };
    if (!getServiceTimezone(outputs)) {
      return [weekly, { key: "places", icon: "event_available", title: refined(t, "config.link_hourly_capacity"), value: refined(t, "config.link_needs_zone"), target: "capacity" }, stock(refined(t, "availability.quantity"))];
    }
    const exceptions = Object.keys(capacity?.overrides ?? {}).length;
    return [weekly, {
      key: "places", icon: "event_available", title: refined(t, "config.link_places"),
      value: Number.isInteger(capacity?.hourly)
        ? `${refined(t, "config.link_places_default", { count: n(capacity.hourly) })} · ${refined(t, "config.link_exceptions", { count: n(exceptions) }, exceptions)}`
        : refined(t, "config.link_not_tracked"),
      target: "capacity",
    }, blocked];
  }
  return outputs.type ? [stock(refined(t, "availability.quantity"))] : [];
}
