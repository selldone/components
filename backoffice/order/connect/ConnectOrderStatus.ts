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
 * Where one Connect OS provider order stands. Shared by the card summary,
 * its stage columns and each provider row, so they never disagree.
 */
export type ConnectOrderStatus =
  | "canceled"
  | "fulfilled"
  | "awaiting_sync"
  | "awaiting_confirmation"
  | "awaiting_fulfillment";

export function connectOrderStatus(connectOrder: any): ConnectOrderStatus {
  if (connectOrder.cancel_at) return "canceled";
  if (connectOrder.fulfill_at) return "fulfilled";
  if (!connectOrder.sync_at) return "awaiting_sync";
  if (connectOrder.connect?.confirm && !connectOrder.confirm_at)
    return "awaiting_confirmation";
  return "awaiting_fulfillment";
}

/**
 * What a provider's error most likely asks of the merchant. Provider errors are
 * free text, so this only picks the hint and the fix button; the message itself
 * is always shown unchanged.
 */
export type ConnectOrderProblem =
  "connection" | "payment" | "address" | "items" | "missing" | "other";

export function connectOrderProblem(error: unknown): ConnectOrderProblem {
  const text = String(error || "");
  if (
    /auth|credential|token|unauthori[sz]ed|forbidden|api key|reconnect/i.test(
      text,
    )
  )
    return "connection";
  if (/\bpay|billing|balance|insufficient funds/i.test(text)) return "payment";
  if (/address|recipient|zip|postal|postcode/i.test(text)) return "address";
  if (/stock|variant|discontinued|\bsku\b/i.test(text)) return "items";
  if (/not found/i.test(text)) return "missing";
  return "other";
}

/** A problem the provider reported; a canceled order keeps its last error only as history. */
export function connectOrderNeedsAttention(connectOrder: any): boolean {
  return !!connectOrder.error && !connectOrder.cancel_at;
}
