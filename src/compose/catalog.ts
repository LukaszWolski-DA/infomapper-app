// InfoCatalog's composition (slice 39, AD-33's new extension point, Q3 as answered): the modules' contributions
// (`CatalogContribution`), joined here and applied after the port's read (`store.catalog.read`), so neither the data
// layer nor InfoCatalog names a module. InfoCube gives its kinds; InfoDocumenter the documents that include an item.

import { canvasesShowing } from "@/domain/catalog/canvases";
import type { CatalogAnchors, CatalogContribution, CatalogDocument, CatalogViewer, LineageNode } from "@/domain/catalog/contribution";
import type { CatalogRef } from "@/domain/catalog/details";
import { coreLineageKinds } from "@/domain/catalog/lineage";
import type { DocumentState } from "@/domain/document/state";
import { lineageIndex, type LineageIndex, type LineageTarget } from "@/domain/model/lineage";
import { buildRequirementIndex, type RequirementIndex } from "@/domain/model/requirement-index";
import type { AttributeFeeds } from "@/domain/model/requirements";
import { coreCatalogDetails, type CatalogDetails, type DetailsInput } from "@/domain/catalog/details";
import { CORE_TABS, coreCatalogItems, type CatalogItem, type CatalogTab } from "@/domain/catalog/items";
import type { CatalogRead } from "@/domain/catalog/read";
import type { WorkspaceSnapshot } from "@/domain/model/workspace-model";
import type { ModuleTable } from "@/domain/types";
import { ALL_TAB, catalogIndex, searchCatalog, textMatches, type CatalogAnswer, type CatalogIndex } from "@/modules/infocatalog/domain/search";
import { facetAnswer, facetOf, itemKey, workspaceFacetValues, type FacetValue } from "@/modules/infocatalog/domain/facets";
import {
  conditionHolds,
  conditionLabel,
  conditionOptionsFor,
  conditionToken,
  keptConditions,
  queryLine,
  workspaceItemLayers,
  type ConditionLayer,
  type ConditionOptions,
  type ItemLayers,
} from "@/modules/infocatalog/domain/conditions";
import { catalogView, KIND_WORDS, markText, shownTabs, type CatalogState, type CatalogView } from "@/modules/infocatalog/domain/view";
import { itemRefText, OFF_CANVAS, offCanvasText, parseItemRef, type CatalogItemView } from "@/modules/infocatalog/domain/item";
import { lineageViews } from "@/modules/infocatalog/domain/lineage-view";
import { lineageTableRows, type TableStart } from "@/modules/infocatalog/domain/lineage-table";
import { RESULTS_START, SCOPE_START } from "@/modules/infocatalog/domain/table-address";
import { columnViews, resultsLabel, tableRowsOut, type CatalogTableView } from "@/modules/infocatalog/domain/table-view";
import { itemMarkdown, resultsCsv, resultsMarkdown, tableCsv, tableMarkdown, type ExportFile } from "@/modules/infocatalog/domain/exports";
import type { ExportRequest } from "@/modules/infocatalog/domain/export-request";
import { entryAt, entryTargetOf, tagList, type EntryState } from "@/modules/infocatalog/domain/entry";
import { personalDataRule } from "@/modules/infocatalog/domain/personal-data";
import { catalogBoxView, type CatalogBoxView } from "@/modules/infocatalog/domain/entry-view";
import { withEntries } from "@/modules/infocatalog/domain/entry-items";
import { INFOCATALOG_TABLES, type CatalogEditor, type CatalogEntry } from "@/modules/infocatalog/domain/types";
import { eventWorkspaceOf, type CatalogEditorsList, type CatalogEditorsSettings, type EditorsState } from "@/modules/infocatalog/domain/editors";
import { peopleList } from "@/modules/infocatalog/domain/people";
import { responsibilityIndex } from "@/modules/infocatalog/domain/responsibility";
import { responsibilityView, type ResponsibilityView } from "@/modules/infocatalog/domain/responsibility-view";
import { COMPLETENESS_KINDS, completenessIndex, type Completeness } from "@/modules/infocatalog/domain/completeness";
import { CUBE_CATALOG } from "@/modules/infocube/domain/catalog";
import { DOCUMENTS_CATALOG } from "@/modules/infodocumenter/domain/catalog";
import { exampleCatalogReadable, getDataStore, isExampleOrganization, type DataStore } from "@/data";
import type { Uuid } from "@/domain/ids";
import type { CatalogOrganization, CatalogWorkspace } from "@/domain/permissions";
import { documentStateFor } from "./documents";
import { STORE_SCHEMA } from "./tables";

export const CATALOG_CONTRIBUTIONS: readonly CatalogContribution[] = [CUBE_CATALOG, DOCUMENTS_CATALOG];

/**
 * The module tables a catalog read takes (the contributions' and what a document's state reads); slice 42: InfoCatalog's
 * own entries, in the same read and under the same rights (step 1's § 7).
 */
export const CATALOG_TABLES: readonly ModuleTable[] = [...new Set([...CATALOG_CONTRIBUTIONS.flatMap((c) => c.tables), ...INFOCATALOG_TABLES])];

/** The tabs after "All": InfoMapper's, then the modules' in the contributions' order. */
export const CATALOG_TABS: readonly CatalogTab[] = [...CORE_TABS, ...CATALOG_CONTRIBUTIONS.flatMap((c) => c.tabs ?? [])];

/**
 * Every item of one workspace: InfoMapper's kinds, then each module's; slice 42 (S42-05): with InfoCatalog's entries
 * (their description and tags searched, the tags and the mark "Catalog"), a module kind placed by its lineage target.
 */
export function workspaceCatalogItems(snapshot: WorkspaceSnapshot<ModuleTable>): CatalogItem[] {
  const items = [...coreCatalogItems(snapshot), ...CATALOG_CONTRIBUTIONS.flatMap((c) => c.items?.(snapshot) ?? [])];
  const entries = ((snapshot.modules as Record<string, readonly unknown[]>).catalog_entry ?? []) as readonly CatalogEntry[];
  const kinds = CATALOG_CONTRIBUTIONS.flatMap((c) => (c.lineage ? [c.lineage(snapshot)] : []));
  const target = (item: CatalogItem) => kinds.reduce<LineageTarget | null>((t, k) => t ?? k.target(item), null);
  const withPeople = withResponsibility(items, snapshot, entries, target);
  return entries.length ? withEntries(withPeople, entries, target) : withPeople;
}

/**
 * Slice 44 (S44-04): each item's effective owner and steward (the inheritance function, one index per workspace), for
 * the facet, the condition and the results' Details. A module kind is placed by its lineage target (InfoMapper's kinds
 * need none: `entryTargetOf` reads their own column first).
 */
function withResponsibility(items: readonly CatalogItem[], snapshot: WorkspaceSnapshot<ModuleTable>, entries: readonly CatalogEntry[], target: (item: CatalogItem) => LineageTarget | null): CatalogItem[] {
  const index = responsibilityIndex(snapshot, entries);
  return items.map((item) => {
    const r = index.of(item, target(item));
    return r ? { ...item, people: { owner: r.owner.text, steward: r.steward.text } } : item;
  });
}

/** The index of a read: its workspaces' items, in the scope's order. */
export function catalogIndexOf(read: CatalogRead<ModuleTable>): CatalogIndex {
  return catalogIndex(read.snapshots.flatMap(workspaceCatalogItems), CATALOG_TABS, read.snapshots.map((s) => s.workspace.id));
}

/** A search of a read (C1: on the server, the first 200 and the counts). */
export const catalogSearch = (read: CatalogRead<ModuleTable>, query: string, tab?: string): CatalogAnswer => searchCatalog(catalogIndexOf(read), query, tab);

/** The documents that include an item, as the viewer sees them in InfoMapper (C4); the document state is built once. */
export function catalogDocuments(snapshot: WorkspaceSnapshot<ModuleTable>, item: CatalogItem, viewer: CatalogViewer, built?: DocumentState<ModuleTable>): CatalogDocument[] {
  const givers = CATALOG_CONTRIBUTIONS.filter((c) => c.documentsIncluding);
  if (!givers.length || !viewer.member) return [];
  const state = built ?? documentStateFor(snapshot);
  return givers.flatMap((c) => c.documentsIncluding!(state, item, viewer));
}

/**
 * The modules' feeds of one workspace (slice 40, Q3): each contribution's own, joined (a module's feeds point to its own
 * attributes, so two never meet on one attribute).
 */
export function catalogFeeds(snapshot: WorkspaceSnapshot<ModuleTable>): AttributeFeeds {
  const out: Record<string, AttributeFeeds[string]> = {};
  for (const c of CATALOG_CONTRIBUTIONS) Object.assign(out, c.feeds?.(snapshot) ?? {});
  return out;
}

/** One workspace's lineage in the catalog (slice 40): the index, an item as its target, a node as the item it opens. */
export interface CatalogLineage {
  readonly index: LineageIndex;
  readonly requirements: RequirementIndex;
  /** Null for an item with no lineage (a classification, a stereotype: C5). */
  readonly target: (item: CatalogItem) => LineageTarget | null;
  /** Null for a node the catalog has no item for. */
  readonly ref: (node: LineageNode) => CatalogRef | null;
}

/**
 * The lineage of one workspace's snapshot (slice 40, S40-01, S40-02): the requirement index with the modules' feeds
 * (Q3), or the one a document state already holds (`requirements`, § 2.12: the drawer builds no second index), and
 * InfoMapper's and the modules' kinds (C3, C5). Pure.
 */
export function catalogLineage(snapshot: WorkspaceSnapshot<ModuleTable>, requirements?: RequirementIndex): CatalogLineage {
  const index = requirements ?? buildRequirementIndex(snapshot.requirements, snapshot.requirementLinks, snapshot.model, catalogFeeds(snapshot));
  const kinds = [coreLineageKinds(snapshot), ...CATALOG_CONTRIBUTIONS.flatMap((c) => (c.lineage ? [c.lineage(snapshot)] : []))];
  return {
    index: lineageIndex(index, snapshot.model),
    requirements: index,
    target: (item) => {
      for (const k of kinds) {
        const t = k.target(item);
        if (t) return t;
      }
      return null;
    },
    ref: (node) => {
      for (const k of kinds) {
        const r = k.ref(node);
        if (r) return r;
      }
      return null;
    },
  };
}

/** Slice 40 (§ 2.3): the documents that hold any of these entities or tables, as the viewer sees them (none without a role). */
export function catalogAnchorDocuments(state: DocumentState<ModuleTable>, anchors: CatalogAnchors, viewer: CatalogViewer): CatalogDocument[] {
  if (!viewer.member) return [];
  const seen = new Set<string>();
  return CATALOG_CONTRIBUTIONS.flatMap((c) => c.documentsIncludingAnchors?.(state, anchors, viewer) ?? []).filter((d) => !seen.has(d.id) && !!seen.add(d.id));
}

/**
 * The licensed organizations whose catalog the person reads (none: no landing zone, no catalog, no "All apps").
 * Fix/help-1-content (Q5): `asked`, the organization an address or a request names: when it is the help's example's, its
 * catalog joins the list, read-only, for everyone signed in; it is never listed otherwise (H5.1).
 */
export async function catalogReadableFor(userId: Uuid, unlocked: ReadonlySet<Uuid>, asked?: unknown): Promise<CatalogOrganization[]> {
  const readable = await getDataStore(STORE_SCHEMA).catalog.readable(userId, unlocked);
  return typeof asked === "string" && isExampleOrganization(asked) ? [...readable, ...(await exampleCatalogReadable(userId, STORE_SCHEMA))] : readable;
}

const SHOWN_KINDS = new Set(CATALOG_TABS.flatMap((t) => t.kinds));

/** How many items a read holds (the kinds the tabs show), for the landing tile's count. */
export const catalogItemCount = (read: CatalogRead<ModuleTable> | null): number =>
  read ? read.snapshots.reduce((n, s) => n + workspaceCatalogItems(s).filter((i) => SHOWN_KINDS.has(i.kind)).length, 0) : 0;

/** Every tab with where it shows: InfoMapper's always, a module's where it is on (its contribution's `on`). */
const TAB_SOURCES: readonly (CatalogTab & { on?: (w: CatalogWorkspace) => boolean })[] = [
  ...CORE_TABS,
  ...CATALOG_CONTRIBUTIONS.flatMap((c) => (c.tabs ?? []).map((t) => ({ ...t, on: c.on }))),
];

/**
 * Slice 40's facets and conditions over one read (S40-03, S40-04), each workspace's lineage from `lineageOf` (built once
 * by a caller that needs it again, slice 41's table): the facets' answer, the conditions kept, whether an item holds
 * them, the conditions' values. Every condition and every facet must hold; the facets' counts take the conditions too.
 */
function filtersOver(
  perWorkspace: readonly (readonly [WorkspaceSnapshot<ModuleTable>, CatalogItem[]])[],
  index: CatalogIndex,
  state: CatalogState,
  panel: boolean,
  lineageOf: (snapshot: WorkspaceSnapshot<ModuleTable>) => CatalogLineage,
  completenessOf?: (snapshot: WorkspaceSnapshot<ModuleTable>) => (item: CatalogItem) => Completeness | null,
) {
  const values = new Map<string, FacetValue[]>();
  const layers = new Map<string, ItemLayers>();
  const options: ConditionOptions = new Map();
  const wantLayers = panel || state.conditions.length > 0;
  for (const [snapshot, items] of perWorkspace) {
    const lineage = lineageOf(snapshot);
    const input = { index: lineage.index, lookup: lineage.requirements.lookup, target: lineage.target };
    // slice 45 (S45-02): every item's completeness in scope, only while the facets are computed (step 1's P2.2)
    const completeness = completenessOf?.(snapshot) ?? completenessFor(snapshot, lineage);
    for (const [k, v] of workspaceFacetValues(snapshot, items, input, completeness)) values.set(k, v);
    if (wantLayers) for (const [k, v] of workspaceItemLayers(snapshot, items, input, options)) layers.set(k, v);
  }
  const conditions = keptConditions(state.conditions, options);
  const holds = (item: CatalogItem) => conditions.every((c) => conditionHolds(layers.get(itemKey(item)), c));
  const facets = facetAnswer(values, textMatches(index, state.q, state.kind).filter(holds), state.filters);
  return { facets, conditions, holds, options };
}

/**
 * A search page's view of a state (S39-03, C1): the organization and the scope as the person reads them, the tabs shown
 * there, one catalog read and the search; null when the person may not read the organization or the workspace (the page
 * answers "not found"). A tab that is not shown in the scope reads as "All".
 */
export async function catalogSearchView(
  userId: Uuid,
  unlocked: ReadonlySet<Uuid>,
  readable: readonly CatalogOrganization[],
  asked: CatalogState,
  /** Slice 40 (S40-03, § 7): the filters are open, so the facets' values and counts are wanted even with none set. */
  panel = false,
): Promise<CatalogView | null> {
  const organization = readable.find((o) => o.id === asked.org);
  if (!organization) return null;
  const scope = asked.scope ? organization.workspaces.filter((w) => w.id === asked.scope) : organization.workspaces;
  if (asked.scope && !scope.length) return null;
  const tabs = shownTabs(TAB_SOURCES, scope);
  const state: CatalogState = { ...asked, kind: asked.kind === ALL_TAB || tabs.some((t) => t.key === asked.kind) ? asked.kind : ALL_TAB };
  const read = scope.length
    ? await getDataStore(STORE_SCHEMA).catalog.read(userId, unlocked, { organizationId: organization.id, workspaceId: asked.scope }, CATALOG_TABLES)
    : { organization, snapshots: [] };
  if (!read) return null;
  const perWorkspace = read.snapshots.map((s) => [s, workspaceCatalogItems(s)] as const);
  const index = catalogIndex(perWorkspace.flatMap(([, items]) => items), tabs, read.snapshots.map((s) => s.workspace.id));
  // slice 45 (step 1's P2.2): each workspace's lineage and completeness built once, only where they are asked
  const lineages = new Map<Uuid, CatalogLineage>();
  const lineageOf = (s: WorkspaceSnapshot<ModuleTable>) => lineages.get(s.workspace.id) ?? (lineages.set(s.workspace.id, catalogLineage(s)), lineages.get(s.workspace.id)!);
  const completenesses = new Map<Uuid, (item: CatalogItem) => Completeness | null>();
  const completenessOf = (s: WorkspaceSnapshot<ModuleTable>) =>
    completenesses.get(s.workspace.id) ?? (completenesses.set(s.workspace.id, completenessFor(s, lineageOf(s))), completenesses.get(s.workspace.id)!);
  const snapshots = new Map(read.snapshots.map((s) => [s.workspace.id, s]));
  // the results' "{met}/{total} filled" (S45-01): for the page's results of the five kinds only
  const rowCompleteness = (item: CatalogItem) => (COMPLETENESS_KINDS.has(item.kind) && snapshots.has(item.workspaceId) ? completenessOf(snapshots.get(item.workspaceId)!)(item) : null);
  // slice 40 (§ 7): the facets and the conditions only while the filters are open or one is set; an unfiltered search
  // does nothing more
  if (!panel && !state.filters.length && !state.conditions.length) return catalogView(state, searchCatalog(index, state.q, state.kind), tabs, scope, undefined, rowCompleteness);
  const { facets, conditions, holds, options } = filtersOver(perWorkspace, index, state, panel, lineageOf, completenessOf);
  const kept: CatalogState = { ...state, filters: facets.filters, conditions: conditions.map(conditionToken) };
  const workspace = state.scope ? scope.find((w) => w.id === state.scope)?.name ?? null : null;
  const query = queryLine({
    kind: state.kind === ALL_TAB ? null : KIND_WORDS[state.kind] ?? state.kind,
    q: state.q,
    workspace,
    facets: facets.labels.map((l) => ({ ...l, facet: facetOf(l.token) })),
    conditions,
    options,
  });
  return catalogView(kept, searchCatalog(index, state.q, state.kind, undefined, (item) => facets.keep(item) && holds(item)), tabs, scope, {
    facets: facets.facets,
    labels: facets.labels,
    conditions: conditions.map((c) => ({ token: conditionToken(c), has: c.has, layer: c.layer, field: c.field, values: c.values, label: conditionLabel(c, options) })),
    conditionOptions: panel ? Object.fromEntries([...options.keys()].map((k) => [k, conditionOptionsFor(k.split(".")[0] as ConditionLayer, k.split(".")[1]!, options)])) : null,
    query,
  }, rowCompleteness);
}

/** Slice 45 (S45-01): one workspace's completeness over its lineage and entries. */
const completenessFor = (snapshot: WorkspaceSnapshot<ModuleTable>, lineage: CatalogLineage) => completenessIndex(snapshot, { index: lineage.index, lookup: lineage.requirements.lookup }, entriesOf(snapshot));

/** A workspace's catalog entries, as the catalog's read holds them (slice 42). */
const entriesOf = (snapshot: WorkspaceSnapshot<ModuleTable>): readonly CatalogEntry[] => ((snapshot.modules as Record<string, readonly unknown[]>).catalog_entry ?? []) as readonly CatalogEntry[];

/** One read of a state's scope (slice 39's search, slice 41's table and exports): the organization, the tabs, the items. */
async function scopeRead(userId: Uuid, unlocked: ReadonlySet<Uuid>, readable: readonly CatalogOrganization[], asked: CatalogState) {
  const organization = readable.find((o) => o.id === asked.org);
  if (!organization) return null;
  const scope = asked.scope ? organization.workspaces.filter((w) => w.id === asked.scope) : organization.workspaces;
  if (asked.scope && !scope.length) return null;
  const tabs = shownTabs(TAB_SOURCES, scope);
  const state: CatalogState = { ...asked, kind: asked.kind === ALL_TAB || tabs.some((t) => t.key === asked.kind) ? asked.kind : ALL_TAB };
  const read = scope.length
    ? await getDataStore(STORE_SCHEMA).catalog.read(userId, unlocked, { organizationId: organization.id, workspaceId: asked.scope }, CATALOG_TABLES)
    : { organization, snapshots: [] };
  if (!read) return null;
  const perWorkspace = read.snapshots.map((s) => [s, workspaceCatalogItems(s)] as const);
  const index = catalogIndex(perWorkspace.flatMap(([, items]) => items), tabs, read.snapshots.map((s) => s.workspace.id));
  const lineages = new Map(read.snapshots.map((s) => [s.workspace.id, catalogLineage(s)]));
  const lineageOf = (s: WorkspaceSnapshot<ModuleTable>) => lineages.get(s.workspace.id)!;
  return { organization, scope, tabs, state, read, perWorkspace, index, lineageOf };
}
type ScopeRead = NonNullable<Awaited<ReturnType<typeof scopeRead>>>;

/**
 * Every result of the search (not the first 200) with slice 40's facets and conditions when set, and its query line
 * (S40-04); nothing on "All" without words, as the search (step 1's correction 5).
 */
function searchResults(ctx: ScopeRead): { items: CatalogItem[]; query: string } {
  const { state, perWorkspace, index, lineageOf, scope } = ctx;
  if (!state.q.trim() && state.kind === ALL_TAB) return { items: [], query: "" };
  if (!state.filters.length && !state.conditions.length) return { items: textMatches(index, state.q, state.kind), query: "" };
  const { facets, conditions, holds, options } = filtersOver(perWorkspace, index, state, false, lineageOf);
  const workspace = state.scope ? scope.find((w) => w.id === state.scope)?.name ?? null : null;
  const query = queryLine({ kind: state.kind === ALL_TAB ? null : KIND_WORDS[state.kind] ?? state.kind, q: state.q, workspace, facets: facets.labels.map((l) => ({ ...l, facet: facetOf(l.token) })), conditions, options });
  return { items: textMatches(index, state.q, state.kind).filter((i) => facets.keep(i) && holds(i)), query };
}

/**
 * The lineage table of a state (slice 41, S41-01, S41-02, C5): one catalog read, each workspace's lineage built once, the
 * rows from the lineage table's pure function (`lineageTableRows`). "Search results" are every result of the search with
 * its facets and conditions. A start or a "related to" the reader may not read, or that is no item, reads as none (C7's
 * rule). Null when the person may not read the organization or the workspace (the page's "not found").
 */
async function tableOf(userId: Uuid, unlocked: ReadonlySet<Uuid>, readable: readonly CatalogOrganization[], asked: CatalogState) {
  const ctx = await scopeRead(userId, unlocked, readable, asked);
  if (!ctx) return null;
  const { state, perWorkspace, read, lineageOf } = ctx;
  const results = searchResults(ctx).items;
  // the start: an item it may read, the results, or everything
  const itemByRef = (ref: string | null) => {
    const r = parseItemRef(ref);
    if (!r) return null;
    const pair = perWorkspace.find(([s]) => s.workspace.id === r.workspaceId);
    return pair?.[1].find((i) => i.kind === r.kind && i.id === r.id && SHOWN_KINDS.has(i.kind)) ?? null;
  };
  const startItem = state.table.start === RESULTS_START || state.table.start === SCOPE_START ? null : itemByRef(state.table.start);
  const start: TableStart = startItem ? { kind: "items", items: [startItem] } : state.table.start === RESULTS_START ? { kind: "items", items: results } : { kind: "scope" };
  const related = itemByRef(state.table.relatedTo);
  const relatedTo = related && related.kind === "entity" ? related : null;
  const kept: CatalogState = {
    ...state,
    table: { ...state.table, start: startItem ? state.table.start : state.table.start === RESULTS_START ? RESULTS_START : SCOPE_START, relatedTo: relatedTo ? state.table.relatedTo : null },
  };
  const t = lineageTableRows({
    workspaces: perWorkspace.map(([snapshot, items]) => {
      const l = lineageOf(snapshot);
      // slice 45 (S45-04): a cell's item with its tags and people (Show's ticks and the exports' details)
      const byRef = new Map(items.map((i) => [`${i.kind}:${i.id}`, i]));
      return { snapshot, index: l.index, requirements: l.requirements, target: l.target, ref: l.ref, item: (r: CatalogRef) => byRef.get(`${r.kind}:${r.id}`) };
    }),
    start,
    columns: kept.table.columns,
    show: kept.table.show,
    gapsOnly: kept.table.gapsOnly,
    relatedTo: relatedTo ? { workspaceId: relatedTo.workspaceId, entityId: relatedTo.id } : null,
    filter: kept.table.filter,
    sort: kept.table.sort,
  });
  const many = read.snapshots.length > 1;
  const names = new Map(read.snapshots.map((s) => [s.workspace.id, s.workspace.name]));
  const relatedLabel = relatedTo ? (many ? `${relatedTo.name} · ${names.get(relatedTo.workspaceId) ?? ""}` : relatedTo.name) : null;
  return { ctx, kept, t, startItem, results, relatedTo, relatedLabel, many };
}

/** S41-01, S41-02: the table's view for the page: the first 500 rows and the counts. */
export async function catalogTableView(userId: Uuid, unlocked: ReadonlySet<Uuid>, readable: readonly CatalogOrganization[], asked: CatalogState): Promise<CatalogTableView | null> {
  const x = await tableOf(userId, unlocked, readable, asked);
  if (!x) return null;
  const { ctx, kept, t, startItem, results, relatedTo, relatedLabel, many } = x;
  const { workspaces, rows } = tableRowsOut(t, !!kept.table.sort && t.columns.includes(kept.table.sort.column));
  const entities = ctx.perWorkspace
    .flatMap(([s, items]) => items.filter((i) => i.kind === "entity").map((i) => ({ ref: itemRefText({ kind: i.kind, workspaceId: i.workspaceId, id: i.id }), label: many ? `${i.name} · ${s.workspace.name}` : i.name })))
    .sort((a, b) => a.label.localeCompare(b.label, "en", { sensitivity: "base" }));
  return {
    state: kept,
    columns: columnViews(t.columns),
    workspaces,
    rows,
    total: t.rows.length,
    gaps: t.gaps,
    infocube: t.infocube,
    startItem: startItem ? { ref: kept.table.start, label: startLabel(startItem) } : null,
    results: results.length,
    relatedTo: relatedTo && relatedLabel ? { ref: kept.table.relatedTo!, label: relatedLabel } : null,
    entities,
  };
}

const startLabel = (item: CatalogItem) => `${item.kindLabel.toLowerCase()} ${item.name}`;
const scopeText = (organization: CatalogOrganization, scope: Uuid | null) =>
  scope ? `Workspace: ${organization.workspaces.find((w) => w.id === scope)?.name ?? ""}` : `Whole organization: ${organization.name}`;

/** When an export is made, as the reader's browser says it (`localTimestamp`), and its offset from UTC in minutes. */
export interface ExportTime {
  readonly generated: string;
  readonly offset: number;
}

/** A time (ISO) to the minute in the reader's zone ("2026-11-21 09:05"). */
const timeIn = (offset: number) => (iso: string) => {
  const d = new Date(new Date(iso).getTime() + offset * 60_000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
};

/** S41-03, S41-04: the lineage table as Markdown or CSV, every row, Show's details as columns (C5: its own read). */
export async function catalogTableExport(userId: Uuid, unlocked: ReadonlySet<Uuid>, readable: readonly CatalogOrganization[], asked: CatalogState, format: "md" | "csv", when: ExportTime): Promise<ExportFile | null> {
  const x = await tableOf(userId, unlocked, readable, asked);
  if (!x) return null;
  const { ctx, kept, t, startItem, results, relatedLabel } = x;
  const input = {
    rows: t,
    show: kept.table.show,
    startFrom: startItem ? `This item: ${startLabel(startItem)}` : kept.table.start === RESULTS_START ? resultsLabel(kept.q, results.length) : "Everything in the scope",
    fileStem: startItem ? startItem.name : kept.table.start === RESULTS_START ? "results" : "all",
    scope: scopeText(ctx.organization, kept.scope),
    relatedTo: relatedLabel,
    rowFilter: kept.table.filter,
    gapsOnly: kept.table.gapsOnly,
    organization: ctx.organization.name,
    generated: when.generated,
  };
  return format === "csv" ? tableCsv(input) : tableMarkdown(input);
}

/** S41-03, S41-04: the search's results as Markdown or CSV, every result with the facets, conditions and kind tab. */
export async function catalogResultsExport(userId: Uuid, unlocked: ReadonlySet<Uuid>, readable: readonly CatalogOrganization[], asked: CatalogState, format: "md" | "csv", when: ExportTime): Promise<ExportFile | null> {
  const ctx = await scopeRead(userId, unlocked, readable, asked);
  if (!ctx) return null;
  const { items, query } = searchResults(ctx);
  // the search's order (S39-03): its ranking over every result
  const kept = new Set(items);
  const ranked = searchCatalog(ctx.index, ctx.state.q, ctx.state.kind, Number.MAX_SAFE_INTEGER, (i) => kept.has(i)).results.map((r) => r.item);
  const order = ctx.state.q.trim() || ctx.state.kind !== ALL_TAB ? ranked : [];
  const names = new Map(ctx.read.snapshots.map((s) => [s.workspace.id, s.workspace.name]));
  const classes = new Map<Uuid, string[]>();
  for (const s of ctx.read.snapshots) {
    const m = s.model;
    const name = new Map(m.classifications.filter((c) => c.deleted_at === null).map((c) => [c.id, c.name]));
    for (const k of m.classificationLinks) {
      const at = k.deleted_at === null ? (k.source_column_id ?? k.source_table_id) : null;
      const n = name.get(k.classification_id);
      if (at && n) (classes.get(at) ?? classes.set(at, []).get(at)!).push(n);
    }
  }
  const tab = ctx.tabs.find((t) => t.key === ctx.state.kind);
  const input = {
    q: ctx.state.q,
    scope: scopeText(ctx.organization, ctx.state.scope),
    kind: tab?.label ?? "All",
    filter: query,
    organization: ctx.organization.name,
    generated: when.generated,
    rows: order.map((i) => ({
      kind: i.kindLabel,
      item: i.name,
      workspace: names.get(i.workspaceId) ?? "",
      details: i.path,
      definition: (i.definition ?? "").replace(/\s*\n\s*/g, " "),
      classifications: [...(classes.get(i.id) ?? []), ...(i.marks.some((m) => m.t === "pii") && !classes.has(i.id) ? ["Personal data"] : [])].join(", "),
      // slice 45 (S45-04): the item's tags and its effective owner and steward
      tags: (i.tags ?? []).map((t) => `#${t}`).join(", "),
      owner: i.people?.owner ?? "",
      steward: i.people?.steward ?? "",
    })),
  };
  return format === "csv" ? resultsCsv(input) : resultsMarkdown(input);
}

/** An item's details: InfoMapper's kinds, else the module whose kind it is. */
function detailsOf(snapshot: WorkspaceSnapshot<ModuleTable>, item: CatalogItem, input: DetailsInput): CatalogDetails | null {
  return coreCatalogDetails(snapshot, item, input) ?? CATALOG_CONTRIBUTIONS.map((c) => c.details?.(snapshot, item, input) ?? null).find((d) => d !== null) ?? null;
}

/**
 * One item's drawer (S39-04, S39-05): read with its workspace's scope (the rights inside the port), its details, where
 * it is shown, the documents that include it as the reader sees them (C4), the owners. Null, the page's "not found",
 * for an item the person may not read or that does not exist; never another answer that would say it exists.
 */
export async function catalogItemView(userId: Uuid, unlocked: ReadonlySet<Uuid>, readable: readonly CatalogOrganization[], org: Uuid, refText: string, unlimited = false): Promise<CatalogItemView | null> {
  const ref = parseItemRef(refText);
  const organization = readable.find((o) => o.id === org);
  const workspace = ref && organization?.workspaces.find((w) => w.id === ref.workspaceId);
  if (!ref || !organization || !workspace) return null;
  const store = getDataStore(STORE_SCHEMA);
  const read = await store.catalog.read(userId, unlocked, { organizationId: organization.id, workspaceId: workspace.id }, CATALOG_TABLES);
  const snapshot = read?.snapshots[0];
  if (!snapshot) return null;
  const items = new Map(workspaceCatalogItems(snapshot).filter((i) => SHOWN_KINDS.has(i.kind)).map((i) => [`${i.kind}:${i.id}`, i]));
  const item = items.get(`${ref.kind}:${ref.id}`);
  if (!item) return null;
  // a table's details name its system's last import (step 1, § 7): one more read, after the rights
  const lastImports: Record<Uuid, string> = {};
  if (item.kind === "source_table") {
    const table = snapshot.model.sourceTables.find((t) => t.id === item.id);
    const last = table ? (await store.model.listImports(workspace.id, table.source_system_id))[0] : undefined;
    if (last && table) lastImports[table.source_system_id] = last.created_at;
  }
  const details = detailsOf(snapshot, item, { item: (kind, id) => items.get(`${kind}:${id}`), lastImports });
  if (!details) return null;
  const member = snapshot.members.find((m) => m.user_id === userId) ?? null;
  const names = new Map(snapshot.people.map((p) => [p.id, p.display_name]));
  const viewer = { userId, member };
  // slice 40 (§ 2.12): the document state is built once, its requirement index read by the lineage too
  const state = documentStateFor(snapshot);
  const itemLineage = catalogLineage(snapshot, state.requirements);
  const { lineage, impact } = lineageViews({
    snapshot,
    item,
    lineage: itemLineage,
    canvasesShowing: (anchors) => canvasesShowing(snapshot, { ...item, anchors, open: undefined }),
    documentsIncluding: (anchors) => catalogAnchorDocuments(state, anchors, viewer),
    unlimited,
  });
  return {
    ref: refText,
    kind: item.kind,
    kindLabel: item.kindLabel,
    id: item.id,
    workspaceId: workspace.id,
    name: item.name,
    path: item.path,
    workspace: { name: workspace.name, archived: workspace.archived, hasRole: workspace.hasRole },
    // slice 42: the drawer has the Catalog box, so not the results' mark "Catalog"
    marks: [...item.marks.filter((m) => m.t !== "catalog").map(markText), ...(workspace.archived ? [{ text: "Archived", tone: "plain" as const }] : [])],
    details,
    canvases: canvasesShowing(snapshot, item),
    documents: catalogDocuments(snapshot, item, viewer, state),
    lineage,
    impact,
    owners: snapshot.members.filter((m) => m.role === "owner").map((m) => names.get(m.user_id) ?? "someone").sort((a, b) => a.localeCompare(b, "en")),
    homeTab: item.open && "tab" in item.open ? item.open.tab : null,
    catalog: catalogBoxOf(snapshot, item, itemLineage, { writable: workspace.writable, organization: organization.name, nameOf: (id) => names.get(id) }),
    responsibility: responsibilityOf(snapshot, item, [...items.values()], itemLineage, workspace.writable),
    // slice 45 (S45-01): the five kinds' checks, from the lineage the drawer built anyway
    completeness: completenessFor(snapshot, itemLineage)(item),
  };
}

/**
 * Slice 44 (S44-01, S44-02): the item's Responsibility from the entries the catalog's read holds (step 1's Q4: no other
 * read), each source opening as the catalog's item at its entry's place (a fact's entity is the fact).
 */
function responsibilityOf(snapshot: WorkspaceSnapshot<ModuleTable>, item: CatalogItem, items: readonly CatalogItem[], lineage: CatalogLineage, writable: boolean): ResponsibilityView | null {
  const entries = ((snapshot.modules as Record<string, readonly unknown[]>).catalog_entry ?? []) as readonly CatalogEntry[];
  const r = responsibilityIndex(snapshot, entries).of(item, lineage.target(item));
  if (!r) return null;
  const at = new Map<string, CatalogRef>();
  for (const i of items) {
    const place = entryTargetOf(i, lineage.target(i));
    const key = place && `${place.column}:${place.id}`;
    if (key && !at.has(key)) at.set(key, { kind: i.kind, id: i.id });
  }
  return responsibilityView(r, writable, (source) => at.get(`${source.place.column}:${source.place.id}`) ?? null);
}

/** Slice 42 (S42-02, S42-03): the item's Catalog box, from the entries the catalog's read holds (C1 a, C7 a). */
function catalogBoxOf(
  snapshot: WorkspaceSnapshot<ModuleTable>,
  item: CatalogItem,
  lineage: CatalogLineage,
  who: { writable: boolean; organization: string; nameOf: (id: Uuid) => string | undefined },
): CatalogBoxView {
  const target = entryTargetOf(item, lineage.target(item));
  const entries = ((snapshot.modules as Record<string, readonly unknown[]>).catalog_entry ?? []) as readonly CatalogEntry[];
  return catalogBoxView({
    hasPlace: !!target,
    entry: target ? entryAt(entries, target) : null,
    writable: who.writable,
    personalData: personalDataRule(snapshot, { lookup: lineage.requirements.lookup, target: lineage.target })(item) === true,
    organization: who.organization,
    nameOf: who.nameOf,
  });
}

/** Slice 44: what the entry dialog suggests: the organization's tags and the names of its people (`peopleList`). */
export interface EntrySuggestions {
  readonly tags: string[];
  readonly people: string[];
}

/** The organization's suggestions from one port read (slice 44, step 1's Q2: it replaced the tags' read). */
async function organizationSuggestionsOf(store: DataStore, userId: Uuid, unlocked: ReadonlySet<Uuid>, organizationId: Uuid): Promise<EntrySuggestions> {
  const read = await store.catalog.organizationSuggestions(userId, unlocked, organizationId, "catalog_entry");
  return { tags: tagList(read.tags), people: peopleList(read.members, read.people) };
}

/**
 * Slice 42 (S42-04), slice 44 (S44-01): the organization's tag list and its people's names for the entry dialog, names
 * only, across every workspace of the organization (the PRD's option a); null unless the person may write catalog
 * entries in the item's workspace (catalog editors included).
 */
export async function catalogEntryTags(userId: Uuid, unlocked: ReadonlySet<Uuid>, readable: readonly CatalogOrganization[], org: Uuid, refText: string): Promise<EntrySuggestions | null> {
  const ref = parseItemRef(refText);
  const organization = readable.find((o) => o.id === org);
  const workspace = ref && organization?.workspaces.find((w) => w.id === ref.workspaceId);
  if (!organization || !workspace?.writable) return null;
  return organizationSuggestionsOf(getDataStore(STORE_SCHEMA), userId, unlocked, organization.id);
}

/** S41-03: one item as Markdown, read as its drawer is (the same rights), with every item of its Lineage. */
export async function catalogItemExport(userId: Uuid, unlocked: ReadonlySet<Uuid>, readable: readonly CatalogOrganization[], org: Uuid, refText: string, when: ExportTime): Promise<ExportFile | null> {
  const item = await catalogItemView(userId, unlocked, readable, org, refText, true);
  const organization = readable.find((o) => o.id === org);
  if (!item || !organization) return null;
  return itemMarkdown({
    name: item.name,
    kindLabel: item.kindLabel,
    path: item.path,
    workspace: item.workspace.name,
    organization: organization.name,
    details: item.details,
    lineage: item.lineage,
    impact: item.impact,
    generated: when.generated,
    timeText: timeIn(when.offset),
    catalog: item.catalog,
    responsibility: item.responsibility,
    completeness: item.completeness,
  });
}

/**
 * What a workspace's home says when "Open in InfoMapper" found the item on no canvas (S39-05, Q9: `?gone=off-canvas&item=
 * {kind}:{id}`, the name read here, never carried in the address); null when the item is not there.
 */
export async function offCanvasNotice(workspaceId: Uuid, ref: string): Promise<string | null> {
  const at = ref.indexOf(":");
  if (at < 1) return null;
  const snapshot = await getDataStore(STORE_SCHEMA).snapshot(workspaceId, CATALOG_TABLES);
  const item = snapshot && workspaceCatalogItems(snapshot).find((i) => i.kind === ref.slice(0, at) && i.id === ref.slice(at + 1));
  return item ? offCanvasText(item.name) : null;
}

// slice 39: what `src/app`'s catalog route reads of InfoCatalog (the address and the view), through the composition root
export { addressOf, stateFromInput, stateOf } from "@/modules/infocatalog/domain/address";
// slice 42: the entry's save, run by `src/app`'s action through `runCommand`
export { saveCatalogEntry, type EntryInput } from "@/modules/infocatalog/domain/entry";
export type { CatalogEntry } from "@/modules/infocatalog/domain/types";
export { exportRequestOf } from "@/modules/infocatalog/domain/export-request";
export { isChannelId } from "@/modules/infocatalog/domain/window";
export { OFF_CANVAS };
export type { CatalogItemView, CatalogState, CatalogTableView, CatalogView, ExportFile };

// ---- slice 41: the export as a streamed answer (step 4's answers, deviation 1) ----

/** A streamed answer's piece: Vercel's 4.5 MB response limit does not apply to a streamed response. */
export const EXPORT_CHUNK = 64 * 1024;

/** A text as a stream of UTF-8 pieces of `EXPORT_CHUNK` bytes (the byte order mark of a CSV kept). */
export function textStream(text: string, chunk: number = EXPORT_CHUNK): ReadableStream<Uint8Array> {
  const bytes = new TextEncoder().encode(text);
  let at = 0;
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (at >= bytes.length) return controller.close();
      controller.enqueue(bytes.subarray(at, at + chunk));
      at += chunk;
    },
  });
}

/**
 * `GET /catalog/export`'s answer for a person (S41-03, S41-04, C5): the file made from its own read through the catalog's
 * port and rights, streamed with its type and its name; 404 for what the person may not read or what does not exist,
 * never another answer that would say it exists.
 */
export async function catalogExportResponse(userId: Uuid, unlocked: ReadonlySet<Uuid>, readable: readonly CatalogOrganization[], request: ExportRequest): Promise<Response> {
  const when = { generated: request.generated, offset: request.offset };
  const { state } = request;
  const file =
    request.what === "item"
      ? state.item
        ? await catalogItemExport(userId, unlocked, readable, state.org, state.item, when)
        : null
      : request.what === "results"
        ? await catalogResultsExport(userId, unlocked, readable, state, request.format, when)
        : await catalogTableExport(userId, unlocked, readable, state, request.format, when);
  if (!file) return new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });
  return new Response(textStream(file.text), {
    headers: {
      "Content-Type": file.type,
      "Content-Disposition": `attachment; filename="${file.file}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

/**
 * Slice 42 (S42-02 to S42-04, C8 a): what a catalog entry's save reads before its command, through the catalog's port and
 * rights (an item the person may not read is null, "not found"): the item's place, its live entry, S40-04's rule, the
 * organization's tag list and the writer's right. The action reads the workspace and the role again through
 * `store.workspaces` so that `runCommand` compares them inside the write (AD-38).
 */
export async function catalogEntryState(
  store: DataStore,
  userId: Uuid,
  unlocked: ReadonlySet<Uuid>,
  org: Uuid,
  refText: string,
  knownVersion: number | null,
): Promise<EntryState | null> {
  const ref = parseItemRef(refText);
  if (!ref) return null;
  const organization = (await store.catalog.readable(userId, unlocked)).find((o) => o.id === org);
  const workspace = organization?.workspaces.find((w) => w.id === ref.workspaceId);
  if (!organization || !workspace) return null;
  const read = await store.catalog.read(userId, unlocked, { organizationId: organization.id, workspaceId: workspace.id }, CATALOG_TABLES);
  const snapshot = read?.snapshots[0];
  if (!snapshot) return null;
  const item = workspaceCatalogItems(snapshot).find((i) => i.kind === ref.kind && i.id === ref.id && SHOWN_KINDS.has(i.kind));
  const lineage = catalogLineage(snapshot);
  const target = item ? entryTargetOf(item, lineage.target(item)) : null;
  const entries = ((snapshot.modules as Record<string, readonly unknown[]>).catalog_entry ?? []) as readonly CatalogEntry[];
  const names = new Map(snapshot.people.map((p) => [p.id, p.display_name]));
  const suggestions = await organizationSuggestionsOf(store, userId, unlocked, organization.id);
  return {
    workspace: { id: workspace.id, name: workspace.name, archived: workspace.archived },
    writable: workspace.writable,
    item: !item ? "gone" : target ?? "none",
    personalData: !!item && personalDataRule(snapshot, { lookup: lineage.requirements.lookup, target: lineage.target })(item) === true,
    current: target ? entryAt(entries, target) : null,
    knownVersion,
    organizationTags: suggestions.tags,
    organizationPeople: suggestions.people,
    nameOf: (id) => names.get(id) ?? "Someone",
    timeOf: (iso) => `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`,
  };
}

/**
 * Slice 44 (S44-03): what the catalog editors' write reads before its command: the organization, the actor's
 * organization role (through `store.organizations.getMember`, so `runCommand` reads it again inside the write), the
 * licence, the members and the editors' rows, and the workspace whose log takes the change events (`eventWorkspaceOf`:
 * the page's, or the person's first live, not archived one there). Null for an organization that does not exist.
 */
export async function catalogEditorsState(store: DataStore, userId: Uuid, organizationId: Uuid, pageWorkspaceId: Uuid | null): Promise<EditorsState | null> {
  const organization = await store.organizations.get(organizationId);
  if (!organization || organization.deleted_at !== null) return null;
  const [member, licences, people, mine] = await Promise.all([
    store.organizations.getMember(organizationId, userId),
    store.organizations.listLicences(organizationId),
    store.catalog.organizationEditors(organizationId),
    store.workspaces.listForUser(userId),
  ]);
  const names = new Map(people.members.map((m) => [m.userId, m.name]));
  return {
    organization: { id: organization.id, name: organization.name },
    actorRole: member?.role ?? null,
    licensed: licences.some((l) => l.deleted_at === null && l.module === "infocatalog"),
    members: new Set(people.members.map((m) => m.userId)),
    rows: people.editors as unknown as CatalogEditor[],
    eventWorkspaceId: eventWorkspaceOf(pageWorkspaceId, organizationId, mine),
    nameOf: (id) => names.get(id) ?? "Someone",
    timeOf: (iso) => `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`,
  };
}

export { setCatalogEditors, EDITOR_TEXTS, type EditorsInput, type EditorsState } from "@/modules/infocatalog/domain/editors";

export type { CatalogEditorsList, CatalogEditorsSettings } from "@/modules/infocatalog/domain/editors";

/** The section's data for an owner or admin of a licensed organization; null otherwise (the dialog shows nothing). */
export async function catalogEditorsSettings(store: DataStore, userId: Uuid, organizationId: Uuid): Promise<CatalogEditorsSettings | null> {
  const [member, licences, people] = await Promise.all([
    store.organizations.getMember(organizationId, userId),
    store.organizations.listLicences(organizationId),
    store.catalog.organizationEditors(organizationId),
  ]);
  if (!member || !["owner", "admin"].includes(member.role) || !licences.some((l) => l.deleted_at === null && l.module === "infocatalog")) return null;
  const live = people.editors.filter((e) => e.deleted_at === null);
  const editors = new Set(live.map((e) => e.user_id));
  // by name as a person reads it ("Łukasz" beside "Lukasz", not after "Z"); the adapters' order is by code units
  const members = [...people.members].sort((a, b) => a.name.localeCompare(b.name, "en") || (a.userId < b.userId ? -1 : 1));
  return { members: members.map((m) => ({ ...m, editor: editors.has(m.userId) })), known: live.map((e) => ({ id: e.id, version: e.version })) };
}


/** For a person who reads the organization's catalog; null otherwise ("not found"). */
export async function catalogEditorsList(store: DataStore, userId: Uuid, unlocked: ReadonlySet<Uuid>, organizationId: Uuid): Promise<CatalogEditorsList | null> {
  const organization = (await store.catalog.readable(userId, unlocked)).find((o) => o.id === organizationId);
  if (!organization) return null;
  const [member, people, mine] = await Promise.all([store.organizations.getMember(organizationId, userId), store.catalog.organizationEditors(organizationId), store.workspaces.listForUser(userId)]);
  const members = new Map(people.members.map((m) => [m.userId, m.name]));
  const editors = people.editors.filter((e) => e.deleted_at === null && members.has(e.user_id)).map((e) => members.get(e.user_id)!);
  const mayChange = !!member && ["owner", "admin"].includes(member.role);
  return { organization: organization.name, editors: [...editors].sort((a, b) => a.localeCompare(b)), changeAt: mayChange ? eventWorkspaceOf(null, organizationId, mine) : null };
}
