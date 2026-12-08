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

/** Delivery states in order; the state an order is in names the last stage it finished. */
const STATES = ["CheckQueue", "OrderConfirm", "PreparingOrder", "SentOrder", "ToCustomer"];

/** The five stages: glyph of {@see BOrderProcessingIcon} and the order timestamp recorded when the stage finished. */
const STAGES = [
  { key: "review", icon: "basket", at: "reserved_at" },
  { key: "confirmation", icon: "selected", at: "confirmed_at" },
  { key: "preparation", icon: "preparation", at: null },
  { key: "delivery", icon: "truck", at: "send_at" },
  { key: "delivered", icon: "check", at: "delivery_at" },
];

/** Next step per finished-stage count: copy key and the card that holds the action. */
const NEXT = [
  { key: "review", target: "items" },
  { key: "review", target: "items" },
  { key: "confirmed", target: "preparation" },
  { key: "ready", target: "delivery" },
  { key: "sent", target: "delivery" },
  { key: "delivered", target: null },
];

export function vendorOrderProgress(order) {
  const reached = STATES.indexOf(order?.delivery_state) + 1;
  const canceled = order?.status === "Canceled";
  const rejected = !canceled && !!order?.reject;
  const waiting = !canceled && !["Payed", "COD"].includes(order?.status);
  const stopped = canceled || rejected;

  const stages = STAGES.map((stage, index) => ({
    key: stage.key,
    icon: stage.icon,
    state: index < reached ? "done" : index === reached ? "now" : "todo",
    // The line after a stage takes the state of the stage it leads to.
    after: index === STAGES.length - 1 ? null : index + 1 < reached ? "done" : index + 1 === reached ? "now" : "todo",
    at: index < reached && stage.at ? order?.[stage.at] || null : null,
  }));

  const next = canceled
    ? { key: "canceled", target: null }
    : rejected
      ? { key: "rejected", target: null }
      : waiting
        ? { key: "waiting", target: null }
        : NEXT[reached];

  return { reached, canceled, rejected, waiting, stopped, done: reached === STAGES.length && !stopped, stages, next };
}
