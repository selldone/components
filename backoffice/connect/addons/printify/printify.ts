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

import type { ConnectSetupContext } from "../types";

/**
 * 🖨 Printify: connection rules.
 *
 * Printify has no sign-in page for apps. The merchant pastes a personal access
 * token, Selldone lists the Printify stores that token can reach, and the
 * merchant picks the one to connect. Both requests go in the body of the setup
 * request, so the token never enters an address.
 */

export interface PrintifyStore {
  id: string;
  title: string;
}

export interface PrintifyDraft {
  token: string;
  /** Stores the token can reach; `null` until the merchant looks them up. */
  stores: PrintifyStore[] | null;
  storeId: string | null;
}

export const printifyDraft = (): PrintifyDraft => ({
  token: "",
  stores: null,
  storeId: null,
});

/** Printable characters only, up to 1,024: the same rule the server applies. */
export const validToken = (token: string) => /^[!-~]{1,1024}$/.test(token);

/** Body of the first request: which stores can this token reach? */
export const storeLookup = (draft: PrintifyDraft) => ({
  token: draft.token,
  lookup: true,
});

/**
 * Keeps only well-formed stores from the lookup answer. One store is selected
 * at once, because there is nothing to choose.
 */
export function receiveStores(draft: PrintifyDraft, stores: unknown) {
  const list = (Array.isArray(stores) ? stores : []).filter(
    (store): store is PrintifyStore =>
      typeof store?.id === "string" &&
      /^[1-9]\d{0,19}$/.test(store.id) &&
      typeof store.title === "string",
  );
  draft.stores = list;
  draft.storeId = list.length === 1 ? list[0].id : null;
}

export function printifyReady(draft: PrintifyDraft) {
  return (
    validToken(draft.token) &&
    !!draft.stores?.some((store) => store.id === draft.storeId)
  );
}

export const printifyParams = (
  draft: PrintifyDraft,
  { params }: ConnectSetupContext,
) => ({
  token: draft.token,
  store_id: draft.storeId,
  test: !!params.test,
  import_out_of_stock_products: !!params.import_out_of_stock_products,
});

/** Forget the token and everything found with it. */
export function clearPrintifyDraft(draft: PrintifyDraft) {
  draft.token = "";
  draft.stores = null;
  draft.storeId = null;
}
