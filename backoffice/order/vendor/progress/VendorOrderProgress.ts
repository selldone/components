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

/**
 * 🚚 Vendor order progress: where one vendor order stands and what the vendor does next.
 * Read by the progress card of the vendor panel order page ({@see BOrderVendorProgress}).
 */

/**
 * One way of fulfilling an order.
 * `states`: delivery states in order; the state an order is in names the last stage it finished.
 * `stages`: glyph of {@see BOrderProcessingIcon}, the order timestamp recorded when the stage finished,
 * and `todo` when an unfinished stage says something else than the same stage of other orders.
 * `next`: per finished-stage count, the copy key and the card that holds the action.
 */
const SHIPPED = {
  states: ["CheckQueue", "OrderConfirm", "PreparingOrder", "SentOrder", "ToCustomer"],
  stages: [
    { key: "review", icon: "basket", at: "reserved_at" },
    { key: "confirmation", icon: "selected", at: "confirmed_at" },
    { key: "preparation", icon: "preparation", at: null },
    { key: "delivery", icon: "truck", at: "send_at" },
    { key: "delivered", icon: "check", at: "delivery_at" },
  ],
  next: [
    { key: "review", target: "items" },
    { key: "review", target: "items" },
    { key: "confirmed", target: "preparation" },
    { key: "ready", target: "delivery" },
    { key: "sent", target: "delivery" },
    { key: "delivered", target: null },
  ],
};

/** A service is done, not shipped: the vendor starts and finishes the work. */
const SERVICE = {
  states: ["CheckQueue", "OrderConfirm", "PreparingOrder", "ToCustomer"],
  stages: [
    { key: "review", icon: "basket", at: "reserved_at" },
    { key: "confirmation", icon: "selected", at: "confirmed_at" },
    { key: "start", icon: "play", at: null },
    { key: "finish", icon: "flag", at: "delivery_at" },
  ],
  next: [
    { key: "service_review", target: "items" },
    { key: "service_review", target: "items" },
    { key: "service_ready", target: "progress" },
    { key: "service_active", target: "progress" },
    { key: "service_delivered", target: null },
  ],
};

/** The shop keeps the codes: the vendor checks them, and only the shop marks the order as delivered. */
const VIRTUAL = {
  states: ["CheckQueue", "OrderConfirm", "PreparingOrder", "ToCustomer"],
  stages: [
    { key: "review", icon: "basket", at: "reserved_at" },
    { key: "confirmation", icon: "selected", at: "confirmed_at" },
    { key: "preparation", todo: "codes", icon: "key", at: null },
    { key: "delivered", todo: "shop_delivers", icon: "check", at: "delivery_at" },
  ],
  next: [
    { key: "virtual_review", target: "items" },
    { key: "virtual_review", target: "items" },
    { key: "virtual_confirmed", target: "preparation" },
    { key: "virtual_ready", target: null },
    { key: "delivered", target: null },
  ],
};

/** The customer downloads from the payment on, so the payment is a stage and the vendor only confirms the files. */
const FILE = {
  states: [],
  stages: [
    { key: "review", icon: "basket", at: "reserved_at" },
    { key: "payment", icon: "payment", at: "payment_at" },
    { key: "confirmation", todo: "files", icon: "selected", at: "confirmed_at" },
  ],
  next: [
    { key: "file_review", target: "items" },
    { key: "file_review", target: "items" },
    { key: "file_review", target: "items" },
    { key: "file_confirmed", target: null },
  ],
};

/**
 * `pending`: count of unresolved reservations or missing codes. A service cannot start before its reservations are approved;
 * a virtual order can be prepared while codes are missing, but the customer does not have them all.
 */
export function vendorOrderProgress(order, pending = 0) {
  const flow = { SERVICE, VIRTUAL, FILE }[order?.type] ?? SHIPPED;
  const { states, stages: steps, next: actions } = flow;
  const confirmed = SHIPPED.states.indexOf(order?.delivery_state) > 0;
  const paid = order?.status === "Payed" || !!order?.payment_at;
  const reached = flow === FILE ? (!paid ? 1 : confirmed ? 3 : 2) : states.indexOf(order?.delivery_state) + 1;
  const canceled = order?.status === "Canceled";
  const rejected = !canceled && !!order?.reject;
  // Pay-on-site service bookings are actionable before payment.
  const active = flow === SERVICE ? ["Reserved", "Payed"] : flow === SHIPPED ? ["Payed", "COD"] : ["Payed"];
  const waiting = !canceled && !active.includes(order?.status);
  const stopped = canceled || rejected;

  const stages = steps.map((stage, index) => ({
    key: stage.key,
    todo: stage.todo ?? stage.key,
    icon: stage.icon,
    state: index < reached ? "done" : index === reached ? "now" : "todo",
    // The line after a stage takes the state of the stage it leads to.
    after: index === steps.length - 1 ? null : index + 1 < reached ? "done" : index + 1 === reached ? "now" : "todo",
    at: index < reached && stage.at ? order?.[stage.at] || null : null,
  }));

  const next = canceled
    ? { key: "canceled", target: null }
    : rejected
      ? { key: "rejected", target: null }
      : waiting
        ? { key: "waiting", target: null }
        : flow === SERVICE && reached === 2 && pending
          ? { key: "service_approval", target: "schedule" }
          : flow === VIRTUAL && reached === 3 && pending
            ? { key: "virtual_missing", target: "items" }
            : flow === SERVICE && order.status === "Reserved" && reached === 1
              ? { key: "service_review", target: "booking" }
              : actions[reached];

  // The vendor has nothing left to do, even when the shop still has to mark the order as delivered.
  const done = !stopped && (reached === steps.length || next.key === "virtual_ready");
  return { reached, confirmed, canceled, rejected, waiting, stopped, done, stages, next };
}
