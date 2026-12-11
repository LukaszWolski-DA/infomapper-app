"use server";

// InfoCatalog's search as the person types (slice 39, S39-03, C1): one server request per search, the rights checked
// inside the catalog index; the answer is the page's view. A state the person may not read answers "not found".

import {
  catalogEditorsList,
  catalogEditorsSettings,
  catalogEditorsState,
  setCatalogEditors,
  type CatalogEditorsList,
  type CatalogEditorsSettings,
  catalogEntryState,
  catalogEntryTags,
  catalogItemView,
  catalogReadableFor,
  catalogSearchView,
  catalogTableView,
  saveCatalogEntry,
  stateFromInput,
  type CatalogEntry,
  type EntryInput,
  type CatalogItemView,
  type CatalogState,
  type CatalogTableView,
  type CatalogView,
} from "@/compose/catalog";
import { STORE_SCHEMA } from "@/compose/tables";
import { getDataStore } from "@/data";
import { runCommand, type ActionResult } from "../_lib/run-command";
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
  const readable = await catalogReadableFor(session.user.id, session.unlocked, state.org);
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
  const readable = await catalogReadableFor(session.user.id, session.unlocked, org);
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
  const readable = await catalogReadableFor(session.user.id, session.unlocked, state.org);
  const view = await catalogTableView(session.user.id, session.unlocked, readable, state);
  return view ? { ok: true, view } : { ok: false };
}


/** What the entry dialog sends (slice 42, S42-02): the item, the version it opened with (null: none), the fields. */
export interface CatalogEntrySave extends EntryInput {
  readonly org: string;
  readonly ref: string;
  readonly version: number | null;
}

const isText = (v: unknown, max: number): v is string => typeof v === "string" && v.length <= max;

/** The fields as the boundary accepts them (lengths are the command's; this only refuses what is not the shape). */
function entryInputOf(input: unknown): CatalogEntrySave | null {
  const x = input as Partial<CatalogEntrySave> | null;
  if (!x || typeof x.org !== "string" || typeof x.ref !== "string") return null;
  if (x.version !== null && !(typeof x.version === "number" && Number.isInteger(x.version))) return null;
  if (!isText(x.description, 20_000) || !isText(x.tags, 5_000) || !Array.isArray(x.examples) || x.examples.length > 50) return null;
  // slice 44: the owner and the steward, absent when the dialog does not send them (kept as stored)
  if ((x.owner !== undefined && !isText(x.owner, 1_000)) || (x.steward !== undefined && !isText(x.steward, 1_000))) return null;
  const examples = x.examples.map((e) => (e && isText(e.value, 2_000) && isText(e.note, 2_000) && typeof e.madeUp === "boolean" ? { value: e.value, note: e.note, madeUp: e.madeUp } : null));
  if (examples.some((e) => !e)) return null;
  return {
    org: x.org,
    ref: x.ref,
    version: x.version,
    description: x.description,
    tags: x.tags,
    examples: examples as CatalogEntrySave["examples"],
    ...(x.owner !== undefined ? { owner: x.owner } : {}),
    ...(x.steward !== undefined ? { steward: x.steward } : {}),
  };
}

/**
 * Slice 42 (S42-02 to S42-04, S42-06; C8 a): writes, changes or removes an item's catalog entry through `runCommand`
 * (one transaction, its change event, the role and the archive read again inside the write; never an undo step). The
 * workspace and the person's role are read through `store.workspaces` so the write compares them (`recordingStore`).
 */
export async function saveCatalogEntryAction(input: CatalogEntrySave): Promise<ActionResult<{ entry: CatalogEntry | null }>> {
  const save = entryInputOf(input);
  if (!save) return { ok: false, code: "invalid", message: "Something went wrong. Nothing was saved." };
  return runCommand(async (ctx, store, user) => {
    const session = await getSession();
    const state = session ? await catalogEntryState(store, user.id, session.unlocked, save.org, save.ref, save.version) : null;
    if (!state) return { ok: false, error: { code: "not_found", message: "This item is no longer in the catalog." } };
    // recorded for the write's own check (AD-38): the archive and the role as read now
    await store.workspaces.get(state.workspace.id);
    await store.workspaces.getMember(state.workspace.id, user.id);
    return saveCatalogEntry(ctx, state, save);
  });
}

/**
 * Slice 42 (S42-04): the organization's tags for the entry dialog's chips; slice 44 (S44-01): with its people's names for
 * the owner and steward fields. Nothing unless the person writes there.
 */
export async function catalogEntryTagsAction(org: string, ref: string): Promise<{ ok: true; tags: string[]; people: string[] } | { ok: false }> {
  const session = await getSession();
  if (!session || typeof org !== "string" || typeof ref !== "string") return { ok: false };
  const readable = await catalogReadableFor(session.user.id, session.unlocked);
  const found = await catalogEntryTags(session.user.id, session.unlocked, readable, org, ref);
  return found ? { ok: true, tags: found.tags, people: found.people } : { ok: false };
}

// ---- slice 44 (S44-03): the catalog editors ----

/** The settings dialog's "Catalog editors": for the organization's owners and admins while it holds the licence. */
export async function catalogEditorsSettingsAction(organizationId: string): Promise<{ ok: true; settings: CatalogEditorsSettings } | { ok: false }> {
  const session = await getSession();
  if (!session || typeof organizationId !== "string" || !session.unlocked.has(organizationId)) return { ok: false };
  const settings = await catalogEditorsSettings(getDataStore(STORE_SCHEMA), session.user.id, organizationId);
  return settings ? { ok: true, settings } : { ok: false };
}

/** What the dialog sends: the organization, the page's workspace (its log takes the change events), the ticked people, the rows it opened with. */
export interface CatalogEditorsSave {
  readonly organizationId: string;
  readonly workspaceId: string | null;
  readonly editors: readonly string[];
  readonly known: readonly { readonly id: string; readonly version: number }[];
}

const isId = (v: unknown): v is string => typeof v === "string" && v.length <= 64;

/**
 * Sets the organization's catalog editors (S44-03; step 1's Q5): `setCatalogEditors` through `runCommand`, the actor's
 * organization role read again inside the write, the organization locked, the change events in the page's workspace.
 */
export async function saveCatalogEditorsAction(input: CatalogEditorsSave): Promise<ActionResult<{ editors: string[]; toast: string }>> {
  const x = input as Partial<CatalogEditorsSave> | null;
  const shapeOk =
    !!x &&
    isId(x.organizationId) &&
    (x.workspaceId === null || isId(x.workspaceId)) &&
    Array.isArray(x.editors) &&
    x.editors.length <= 1_000 &&
    x.editors.every(isId) &&
    Array.isArray(x.known) &&
    x.known.length <= 1_000 &&
    x.known.every((k) => k && isId(k.id) && Number.isInteger(k.version));
  if (!shapeOk) return { ok: false, code: "invalid", message: "Something went wrong. Nothing was saved." };
  return runCommand(async (ctx, store, user) => {
    const state = await catalogEditorsState(store, user.id, x.organizationId!, x.workspaceId ?? null);
    if (!state) return { ok: false, error: { code: "not_found", message: "This organization does not exist." } };
    return setCatalogEditors(ctx, state, { organizationId: x.organizationId!, editors: x.editors!, known: x.known! });
  });
}

/** InfoCatalog's read-only list of the organization's catalog editors (everyone who reads its catalog). */
export async function catalogEditorsListAction(organizationId: string): Promise<{ ok: true; list: CatalogEditorsList } | { ok: false }> {
  const session = await getSession();
  if (!session || typeof organizationId !== "string") return { ok: false };
  const list = await catalogEditorsList(getDataStore(STORE_SCHEMA), session.user.id, session.unlocked, organizationId);
  return list ? { ok: true, list } : { ok: false };
}
