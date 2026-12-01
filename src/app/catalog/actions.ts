"use server";

// InfoCatalog's search as the person types (slice 39, S39-03, C1): one server request per search, the rights checked
// inside the catalog index; the answer is the page's view. A state the person may not read answers "not found".

import {
  catalogItemView,
  catalogReadableFor,
  catalogSearchView,
  catalogTableView,
  stateFromInput,
  type CatalogItemView,
  type CatalogState,
  type CatalogTableView,
  type CatalogView,
} from "@/compose/catalog";
import { getSession } from "../_lib/session";
import { withTiming } from "../_lib/timing";

/** `panel` (slice 40, S40-03): the filters are open, so the answer brings the facets' values and counts. */
export async function catalogSearchAction(input: CatalogState & { panel?: boolean }): Promise<{ ok: true; view: CatalogView } | { ok: false }> {
  // slice 39, step 7b (AD-37): with INFOMAPPER_TIMING=1 one log line of numbers per search (no id, word or name)
  return withTiming(() => search(input), (summary, r) => console.log(`timing ${JSON.stringify({ route: "catalog-search", ok: r.ok, ...summary })}`));
}

async function search(input: CatalogState & { panel?: boolean }): Promise<{ ok: true; view: CatalogView } | { ok: false }> {
  const session = await getSession();
  if (!session || typeof input?.org !== "string") return { ok: false };
  // slice 41: every field read as the address reads it, the tab and the table's settings kept
  const state = stateFromInput(input);
  if (!state) return { ok: false };
  const readable = await catalogReadableFor(session.user.id, session.unlocked);
  const view = await catalogSearchView(session.user.id, session.unlocked, readable, state, input.panel === true);
  return view ? { ok: true, view } : { ok: false };
}

/** One item's drawer (S39-04): "not found" (`ok: false`) for an item the person may not read, as for one that is gone. */
export async function catalogItemAction(org: string, ref: string): Promise<{ ok: true; item: CatalogItemView } | { ok: false; signedOut?: true }> {
  return withTiming(() => item(org, ref), (summary, r) => console.log(`timing ${JSON.stringify({ route: "catalog-item", ok: r.ok, ...summary })}`));
}

async function item(org: string, ref: string): Promise<{ ok: true; item: CatalogItemView } | { ok: false; signedOut?: true }> {
  const session = await getSession();
  // slice 41 (S41-05): a session gone says so, so the details window reloads itself into the sign-in
  if (!session) return { ok: false, signedOut: true };
  if (typeof org !== "string" || typeof ref !== "string") return { ok: false };
  const readable = await catalogReadableFor(session.user.id, session.unlocked);
  const item = await catalogItemView(session.user.id, session.unlocked, readable, org, ref);
  return item ? { ok: true, item } : { ok: false };
}

/** Slice 41 (S41-01, S41-02, C5): the lineage table's first 500 rows and counts for a state, read as the search reads. */
export async function catalogTableAction(input: CatalogState): Promise<{ ok: true; view: CatalogTableView } | { ok: false }> {
  return withTiming(() => table(input), (summary, r) => console.log(`timing ${JSON.stringify({ route: "catalog-table", ok: r.ok, ...summary })}`));
}

async function table(input: CatalogState): Promise<{ ok: true; view: CatalogTableView } | { ok: false }> {
  const session = await getSession();
  const state = session ? stateFromInput(input) : null;
  if (!session || !state) return { ok: false };
  const readable = await catalogReadableFor(session.user.id, session.unlocked);
  const view = await catalogTableView(session.user.id, session.unlocked, readable, state);
  return view ? { ok: true, view } : { ok: false };
}

