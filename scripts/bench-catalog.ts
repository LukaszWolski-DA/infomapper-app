// Benchmark (slice 39, step 2; C1: reference figures only, no bar; not part of `npm test`): InfoCatalog's read and search
// on the real code, at the size of Łukasz's test model (4,871 rows) and four times that. The model: the seed with "Performance test" (2,713 catalog
// items), its workspace cloned with every id remapped into more workspaces of InfoMate, which holds the `infocatalog`
// licence in the copy; Łukasz reads them all. Timed: `store.catalog.read` (the timing record, AD-37), the index
// (`catalogIndexOf`: the items, folded once) and a search (`searchCatalog`). One warm-up, then 9 rounds; median, fastest,
// slowest. Never reads a data file: everything is built in memory and written to a temporary copy.
// Slice 40, step 2: the lineage (`catalogLineage`, `src/domain/model/lineage.ts`) over the same read, pure: its build for
// every workspace, one entity's Lineage and Impact (the one with the most attributes), and every item's lineage target
// asked for its requirements and systems (what a filtered search would ask of every item, step 4).
// Slice 41, step 2: the lineage table's rows over the same read (`lineageTableRows`, pure: each workspace's lineage built,
// then the paths) for "Everything in the scope" with "Full path" and with every column, on both adapters; the rows as
// JSON (all, and the first 500 the page gets) and the exports' text (CSV and a Markdown table of every row, before
// Show's details).
// Slice 42, step 6: InfoCatalog's entries on a third of each workspace's entities, attributes, source tables, source
// columns and mappings (a description of about 200 characters, two examples, two or three tags of a list of 30), unless
// BENCH_ENTRIES=0; timed besides: a "#" search, the save (`catalogEntryState`, `saveCatalogEntry` and the store's write)
// and the organization's tags (`catalog.organizationTags`; since slice 44 `catalog.organizationSuggestions`, with the names).
// Slice 44, step 6: owners and stewards, set mostly on parents so most values are inherited (unless BENCH_PEOPLE=0):
// every source system an owner and a steward; every second entity and source table entry an owner, every third a
// steward; one attribute and column entry in ten an owner of its own; 40 names. Timed besides: a search with the facet
// "Owner or steward" ticked and with the condition "has no owner", and how many items end with an effective owner.
// Slice 45, step 2: every item's completeness, and searches with the facets Completeness and Tag and the condition "has
// no catalog entry".
// Run: npx tsx scripts/bench-catalog.ts
//      BENCH_PG=postgres://user@127.0.0.1:<port>/<empty database> npx tsx scripts/bench-catalog.ts   (also Postgres;
//      a database on this machine only, emptied first, never infomapper-dev)

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { performance } from "node:perf_hooks";
import { CATALOG_TABLES, catalogIndexOf, catalogItemView, catalogLineage, catalogExportResponse, catalogItemExport, catalogResultsExport, catalogSearchView, catalogTableView, workspaceCatalogItems, type CatalogLineage } from "../src/compose/catalog";
import { STORE_SCHEMA } from "../src/compose/tables";
import type { DevDb } from "../src/data/local/schema";
import { SEED_IDS } from "../src/data/local/seed";
import { LARGE_IDS } from "../src/data/local/seed-large";
import { createLocalDataStore } from "../src/data/local/store";
import type { DataStore } from "../src/data/ports";
import { newTimingRecord, setTimingSource, timedStore, timingSummary } from "../src/data/timing";
import type { CatalogRead, CatalogScope } from "../src/domain/catalog/read";
import type { ModuleTable } from "../src/domain/types";
import { uuidv7 } from "../src/domain/ids";
import { searchCatalog, textMatches } from "../src/modules/infocatalog/domain/search";
import { facetAnswer, workspaceFacetValues, type FacetValue } from "../src/modules/infocatalog/domain/facets";
import { workspaceItemLayers, type ConditionOptions } from "../src/modules/infocatalog/domain/conditions";
import { completenessIndex } from "../src/modules/infocatalog/domain/completeness";
import { DEFAULT_TABLE } from "../src/modules/infocatalog/domain/table-address";
import { lineageTableRows, PICKABLE, QUICK_PICKS, tableRowsView, type TableRows } from "../src/modules/infocatalog/domain/lineage-table";
import { csvText } from "../src/modules/infocatalog/domain/csv";
import { escapeText, tableLines } from "../src/domain/markdown/markdown";
import { assertLocalDatabase, preparePostgres } from "../tests/contract/shared";
import { catalogEntryState, saveCatalogEntry } from "../src/compose/catalog";
import type { CommandContext } from "../src/domain/changes";
import { seedRows } from "./lib/seed-rows";

type Row = Record<string, unknown> & { id?: string; workspace_id?: string };
const ROUNDS = 9;
const ms = (v: number) => `${v.toFixed(1)} ms`;
/** The size of Łukasz's test model (rows, slice 31's copy); its catalog items are fewer. */
const MODEL_ITEMS = 4_871;
const QUERIES = ["customer", "cust id", "zrodlo", "a", "qqqq", "order date key", "#Core", "#core #finance", "customer #core", "stewards"];

async function time(label: string, run: () => unknown): Promise<number> {
  await run();
  const times: number[] = [];
  for (let i = 0; i < ROUNDS; i++) {
    const t = performance.now();
    await run();
    times.push(performance.now() - t);
  }
  times.sort((a, b) => a - b);
  const median = times[Math.floor(ROUNDS / 2)]!;
  console.log(`    ${label}: median ${ms(median)}, fastest ${ms(times[0]!)}, slowest ${ms(times.at(-1)!)}`);
  return median;
}

/** The workspace's rows copied into a new workspace of the same organization, every id of them remapped. */
function cloneWorkspace(db: Record<string, Row[]>, wsId: string, copy: number, at: { t: number }): void {
  const ids = new Set<string>([wsId]);
  const picked: [string, Row[]][] = [];
  for (const [table, rows] of Object.entries(db)) {
    if (!Array.isArray(rows)) continue;
    const mine = table === "workspace" ? rows.filter((r) => r.id === wsId) : rows.filter((r) => r.workspace_id === wsId);
    if (!mine.length) continue;
    picked.push([table, mine]);
    for (const r of mine) if (typeof r.id === "string") ids.add(r.id);
  }
  const map = new Map([...ids].map((id) => [id, uuidv7(at.t++)]));
  const uuid = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;
  for (const [table, rows] of picked) {
    const copies = JSON.parse(JSON.stringify(rows).replace(uuid, (u) => map.get(u) ?? u)) as Row[];
    if (table === "workspace") for (const w of copies) w.name = `${String(w.name)} ${copy}`;
    db[table]!.push(...copies);
  }
}

function model(workspaces: number): DevDb {
  const at = new Date("2026-11-27T10:00:00.000Z");
  const db = seedRows(at) as unknown as Record<string, Row[]>;
  const clock = { t: at.getTime() };
  for (let c = 2; c <= workspaces; c++) cloneWorkspace(db, LARGE_IDS.workspace, c, clock);
  const iso = at.toISOString();
  db.organization_licence!.push({ id: uuidv7(clock.t++), version: 1, created_at: iso, created_by: SEED_IDS.userLukasz, updated_at: iso, updated_by: SEED_IDS.userLukasz, deleted_at: null, organization_id: SEED_IDS.orgInfoMate, module: "infocatalog" });
  if (process.env.BENCH_ENTRIES !== "0") {
    addEntries(db, clock, iso);
    addSystemPeople(db, clock, iso);
  }
  return db as unknown as DevDb;
}

const ITEM_COLUMNS = ["concept_id", "entity_id", "attribute_id", "relationship_id", "source_system_id", "source_table_id", "source_column_id", "mapping_id", "requirement_id", "classification_id", "stereotype_id"];
const TAGS = Array.from({ length: 30 }, (_, i) => (i === 0 ? "Core" : i === 1 ? "Finance" : `Tag ${i}`));

/** Slice 42: an entry on every third live entity, attribute, source table, source column and mapping. */
function addEntries(db: Record<string, Row[]>, clock: { t: number }, iso: string): void {
  const entries = (db.catalog_entry ??= []);
  let k = 0;
  for (const [table, column] of [["entity", "entity_id"], ["attribute", "attribute_id"], ["source_table", "source_table_id"], ["source_column", "source_column_id"], ["mapping", "mapping_id"]] as const) {
    for (const r of db[table] ?? []) {
      if (r.deleted_at || (table === "entity" && r.model_level === "dimensional") || k++ % 3) continue;
      entries.push({
        id: uuidv7(clock.t++),
        workspace_id: r.workspace_id,
        ...Object.fromEntries(ITEM_COLUMNS.map((c) => [c, c === column ? r.id : null])),
        description: `What ${String(r.name ?? "it")} means in practice, how the teams use it and the quirks people found: loaded every night, checked by the data stewards, kept for seven years. Item ${k}.`,
        examples: [
          { value: `example-${k}`, note: "made up for the catalog", made_up: true },
          { value: `${k}`, note: null, made_up: true },
        ],
        // the n-th entry: every tag of the 30 used about as often (k itself is always 1 more than a multiple of 3)
        tags: ((n) => [TAGS[n % 30]!, TAGS[(n * 7 + 3) % 30]!, ...(n % 2 ? [TAGS[(n * 11 + 5) % 30]!] : [])])(entries.length).filter((t, i, all) => all.indexOf(t) === i),
        ...peopleFor(table, entries.length),
        version: 1,
        created_at: iso,
        created_by: SEED_IDS.userAnna,
        updated_at: iso,
        updated_by: SEED_IDS.userAnna,
        deleted_at: null,
      });
    }
  }
}

/** Slice 44, step 6: 40 names, owners and stewards mostly on parents (entities, tables, every system), a few on children. */
const PEOPLE = Array.from({ length: 40 }, (_, i) => (i === 0 ? "Finance team" : `Data team ${i}`));
const PEOPLE_ON = process.env.BENCH_PEOPLE !== "0";
function peopleFor(table: string, n: number): { owner_text: string | null; steward_text: string | null } {
  if (!PEOPLE_ON) return { owner_text: null, steward_text: null };
  const parent = table === "entity" || table === "source_table";
  return {
    owner_text: (parent && n % 2 === 0) || (!parent && table !== "mapping" && n % 10 === 0) ? PEOPLE[n % 40]! : null,
    steward_text: parent && n % 3 === 0 ? PEOPLE[(n * 7 + 1) % 40]! : null,
  };
}

/** Every source system an entry with an owner and a steward (the top of the source chain). */
function addSystemPeople(db: Record<string, Row[]>, clock: { t: number }, iso: string): void {
  if (!PEOPLE_ON) return;
  const entries = (db.catalog_entry ??= []);
  for (const [i, s] of (db.source_system ?? []).filter((x) => !x.deleted_at).entries()) {
    entries.push({
      id: uuidv7(clock.t++),
      workspace_id: s.workspace_id,
      ...Object.fromEntries(ITEM_COLUMNS.map((c) => [c, c === "source_system_id" ? s.id : null])),
      description: null,
      examples: [],
      tags: [],
      owner_text: PEOPLE[i % 40]!,
      steward_text: PEOPLE[(i + 20) % 40]!,
      version: 1,
      created_at: iso,
      created_by: SEED_IDS.userAnna,
      updated_at: iso,
      updated_by: SEED_IDS.userAnna,
      deleted_at: null,
    });
  }
}

/** Slice 40, step 2: the lineage over one read (pure: the same on both adapters, so measured once). */
async function measureLineage(read: CatalogRead<ModuleTable>): Promise<void> {
  let lineages: CatalogLineage[] = [];
  await time(`the lineage's build (${read.snapshots.length} workspaces: requirement index with the feeds, lineage index, kinds)`, () => (lineages = read.snapshots.map((s) => catalogLineage(s))));
  // the entity with the most attributes, of the first workspace like "Performance test"
  const i = read.snapshots.findIndex((s) => s.workspace.id === LARGE_IDS.workspace);
  const snapshot = read.snapshots[i]!;
  const counts = new Map<string, number>();
  for (const a of snapshot.model.attributes) if (a.deleted_at === null) counts.set(a.entity_id, (counts.get(a.entity_id) ?? 0) + 1);
  const [entityId, n] = [...counts].sort((a, b) => b[1] - a[1])[0]!;
  const target = { kind: "entity" as const, id: entityId };
  const l = lineages[i]!;
  await time(`one entity's Lineage and Impact (${n} attributes)`, () => [l.index.lineageOf(target), l.index.impactOf(target)]);
  const lineage = l.index.lineageOf(target)!;
  console.log(`      lineage: ${lineage.tables.length} tables, ${lineage.columns.length} columns, ${lineage.attributes.length} attributes, ${lineage.requirements.length} requirements`);
  const items = read.snapshots.map((s) => workspaceCatalogItems(s));
  // slice 44, step 6: how many items have an effective owner or steward, and how many of those are inherited
  {
    const all = items.flat().filter((i) => i.people);
    const withOwner = all.filter((i) => i.people!.owner).length;
    const withSteward = all.filter((i) => i.people!.steward).length;
    console.log(`      people: ${all.length.toLocaleString("en")} items with Responsibility, ${withOwner.toLocaleString("en")} with an owner, ${withSteward.toLocaleString("en")} with a steward`);
  }
  // slice 40, step 4: the facets' parts over the same read (pure): every item's values, then the counts and the keep
  let values = new Map<string, FacetValue[]>();
  await time("the facets' values of every item (workspaceFacetValues, with each workspace's lineage built)", () => {
    values = new Map();
    read.snapshots.forEach((s, w) => {
      const l = catalogLineage(s);
      for (const [k, v] of workspaceFacetValues(s, items[w]!, { index: l.index, lookup: l.requirements.lookup, target: l.target })) values.set(k, v);
    });
  });
  // slice 45, step 2: every item's completeness (each workspace's lineage built, as the page does with the filters open)
  await time("the completeness of every item (completenessIndex, with each workspace's lineage built)", () => {
    read.snapshots.forEach((s, w) => {
      const l = catalogLineage(s);
      const of = completenessIndex(s, { index: l.index, lookup: l.requirements.lookup }, ((s.modules as unknown as Record<string, unknown[]>).catalog_entry ?? []) as never);
      for (const item of items[w]!) of(item);
    });
  });
  const all = items.flat();
  await time("the facets' counts and the filter (facetAnswer over every item, two facets ticked)", () => facetAnswer(values, all, ["class:PII", "gap:unmapped", "gap:nodef"]));
  // slice 40, step 5: every item's layers for the conditions (each workspace's lineage built again, as the page does)
  await time("the conditions' layers of every item (workspaceItemLayers, with each workspace's lineage built)", () => {
    const options: ConditionOptions = new Map();
    read.snapshots.forEach((s, w) => {
      const l = catalogLineage(s);
      workspaceItemLayers(s, items[w]!, { index: l.index, lookup: l.requirements.lookup, target: l.target }, options);
    });
  });
  const cIndex = catalogIndexOf(read);
  await time('the text match for "a" (textMatches)', () => textMatches(cIndex, "a"));
  const total = items.reduce((x, xs) => x + xs.length, 0);
  await time(`every item's requirements and systems (${total.toLocaleString("en")} items)`, () => {
    let k = 0;
    items.forEach((xs, w) => {
      for (const it of xs) {
        const t = lineages[w]!.target(it);
        if (t) k += lineages[w]!.index.requirementsOf(t).length + lineages[w]!.index.systemsOf(t).length;
      }
    });
    return k;
  });
}

/** Slice 41, step 2: the lineage table for everything in the scope, Full path and every column. */
async function measureTable(read: CatalogRead<ModuleTable>): Promise<void> {
  const kb = (s: string) => `${(Buffer.byteLength(s) / 1024).toFixed(0)} KB`;
  for (const [label, columns] of [["Full path", QUICK_PICKS[2]!.columns], ["every column", PICKABLE]] as const) {
    let t: TableRows | null = null;
    await time(`the lineage table, everything, ${label} (lineageTableRows, each workspace's lineage built)`, () => {
      const workspaces = read.snapshots.map((snapshot) => {
        const l = catalogLineage(snapshot);
        return { snapshot, index: l.index, requirements: l.requirements, target: l.target, ref: l.ref };
      });
      t = lineageTableRows({ workspaces, start: { kind: "scope" }, columns, show: [], gapsOnly: false, relatedTo: null, filter: "", sort: null });
    });
    const rows = t as unknown as TableRows;
    const header = rows.columns.map(String);
    const texts = rows.rows.map((r) => r.cells.map((c) => c.text));
    const csv = csvText(header, texts);
    const md = tableLines(header.map(escapeText), texts.map((r) => r.map((x) => (x ? escapeText(x) : "–"))));
    console.log(`      ${rows.rows.length.toLocaleString("en")} rows (${rows.gaps.toLocaleString("en")} with a gap); as JSON ${kb(JSON.stringify(rows.rows))}, the first 500 ${kb(JSON.stringify(tableRowsView(rows, false)))}; CSV ${kb(csv)}, Markdown ${kb(md)}`);
  }
}

async function measure(side: string, raw: DataStore): Promise<void> {
  console.log(`  -- ${side}`);
  const store = timedStore(raw);
  const unlocked = new Set([SEED_IDS.orgInfoMate, SEED_IDS.orgRetailCo]);
  const scope: CatalogScope = { organizationId: SEED_IDS.orgInfoMate, workspaceId: null };
  const read = () => store.catalog.read(SEED_IDS.userLukasz, unlocked, scope, CATALOG_TABLES);
  await time("catalog.read (every readable workspace)", read);
  let record = newTimingRecord();
  setTimingSource(() => record);
  record = newTimingRecord();
  const once = (await read())!;
  console.log(`    timing record of one read: ${JSON.stringify(timingSummary(record))}`);
  let index = catalogIndexOf(once);
  await time(`the index (${once.snapshots.length} workspaces)`, () => (index = catalogIndexOf(once)));
  console.log(`    ${index.items.length.toLocaleString("en")} items`);
  if (side === "local adapter") await measureLineage(once);
  await measureTable(once);
  for (const q of QUERIES) {
    let n = 0;
    await time(`search "${q}"`, () => (n = searchCatalog(index, q).counts.all!));
    console.log(`      ${n.toLocaleString("en")} results`);
  }
  // slice 39, step 5: what one request of the page runs (catalogSearchAction less the session): the rights, the read, the
  // index, the search and the view, through the store the composition root makes
  const readable = await store.catalog.readable(SEED_IDS.userLukasz, unlocked);
  if (process.env.INFOMAPPER_DATA !== "postgres" && !process.env.INFOMAPPER_DEV_DB?.includes("im-bench-catalog-")) throw new Error("The bench's store must be its temporary copy.");
  for (const q of ["customer", "a"]) {
    await time(`the page's search "${q}" (catalogSearchView)`, () => catalogSearchView(SEED_IDS.userLukasz, unlocked, readable, { org: SEED_IDS.orgInfoMate, q, scope: null, kind: "all", item: null, filters: [], conditions: [], tab: "search", table: DEFAULT_TABLE }));
  }
  // slice 40, step 4: a filtered search (every workspace's lineage and facet values, the facets' counts): the filters
  // open with none ticked, then with two facets ticked (Personal data, and "Not mapped" or "No definition")
  // slice 40, step 5: with two conditions ("has personal data", "has no requirement(kind = Data quality rule)"), the
  // filters open (every item's layers and the dialog's values)
  const TWO = ["has.pii", "no.requirement.kind:dq_rule"];
  const filtered: [string, string, string[], string[]][] = [
    ["a, the filters open, none ticked", "a", [], []],
    ["a, Personal data and a gap", "a", ["class:PII", "gap:unmapped", "gap:nodef"], []],
    ["customer, Personal data and a gap", "customer", ["class:PII", "gap:unmapped", "gap:nodef"], []],
    ["a, two conditions", "a", [], TWO],
    ["customer, two conditions", "customer", [], TWO],
    ["a, a facet and two conditions", "a", ["gap:nodef"], TWO],
    // slice 44, step 6
    ["a, Owner or steward = Finance team", "a", ["owner:finance team"], []],
    ["a, has no owner", "a", [], ["no.people.role:owner"]],
    // slice 45, step 2
    ["a, Completeness = Missing 2 or more", "a", ["comp:missing2"], []],
    [`a, Tag = #${TAGS[0]}`, "a", [`tag:${TAGS[0]!.toLowerCase()}`], []],
    ["a, Completeness, Tag and has no catalog entry", "a", ["comp:missing1", `tag:${TAGS[0]!.toLowerCase()}`], ["no.entry"]],
  ];
  for (const [label, q, filters, conditions] of filtered) {
    let shown = 0;
    await time(`the page's filtered search: ${label} (catalogSearchView)`, async () => {
      const v = await catalogSearchView(SEED_IDS.userLukasz, unlocked, readable, { org: SEED_IDS.orgInfoMate, q, scope: null, kind: "all", item: null, filters, conditions, tab: "search", table: DEFAULT_TABLE }, true);
      shown = v?.total ?? 0;
    });
    console.log(`      ${shown.toLocaleString("en")} results`);
  }
  // slice 40, step 3: the drawer's request (catalogItemView: the read of one workspace, the details, the document state
  // once, Lineage and Impact), for Customer (the demo, InfoCube on) and the entity of "Performance test" with the most attributes
  const big = (() => {
    const s = once.snapshots.find((x) => x.workspace.id === LARGE_IDS.workspace)!;
    const counts = new Map<string, number>();
    for (const a of s.model.attributes) if (a.deleted_at === null) counts.set(a.entity_id, (counts.get(a.entity_id) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1])[0]!;
  })();
  const retail = once.snapshots.find((x) => x.workspace.id === SEED_IDS.wsRetailDwh);
  const customer = retail?.model.entities.find((e) => e.name === "Customer" && e.model_level === "logical");
  const drawers: [string, string][] = [[`the entity with ${big[1]} attributes`, `entity:${LARGE_IDS.workspace}:${big[0]}`]];
  if (retail && customer) drawers.unshift(["Customer", `entity:${retail.workspace.id}:${customer.id}`]);
  // slice 41, step 3: the table's request (catalogTableAction less the session: the rights, the read, every workspace's
  // lineage, the rows, the first 500 for the page), everything in the scope, and the JSON the page receives
  for (const [label, columns] of [["Full path", QUICK_PICKS[2]!.columns], ["every column", PICKABLE]] as const) {
    let bytes = 0;
    let n = 0;
    await time(`the table's request, everything, ${label} (catalogTableView)`, async () => {
      const v = await catalogTableView(SEED_IDS.userLukasz, unlocked, readable, { org: SEED_IDS.orgInfoMate, q: "", scope: null, kind: "all", item: null, filters: [], conditions: [], tab: "lineage", table: { ...DEFAULT_TABLE, columns, show: [] } });
      bytes = Buffer.byteLength(JSON.stringify(v));
      n = v?.rows.length ?? 0;
    });
    console.log(`      the page's answer: ${n} rows, ${(bytes / 1024).toFixed(0)} KB as JSON`);
  }
  // slice 41, step 4: the largest exports (catalogTableExport: its own read, every row, every column and every Show
  // detail), Markdown and CSV, and the results' (the search "a", every result)
  const when = { generated: "2026-11-29T21:05+01:00", offset: 60 };
  const everything = { org: SEED_IDS.orgInfoMate, q: "", scope: null, kind: "all", item: null, filters: [], conditions: [], tab: "lineage" as const, table: { ...DEFAULT_TABLE, columns: PICKABLE, show: ["types", "status", "classes"] as const } };
  for (const format of ["md", "csv"] as const) {
    let bytes = 0;
    // slice 41, step 4's answers: through the route's answer (catalogExportResponse), its stream read to its end
    let pieces = 0;
    let status = 0;
    await time(`the table's export through GET /catalog/export, everything, every column and detail, ${format} (catalogExportResponse, the stream read)`, async () => {
      const res = await catalogExportResponse(SEED_IDS.userLukasz, unlocked, readable, { what: "table", format, state: everything, ...when });
      status = res.status;
      const reader = res.body!.getReader();
      bytes = 0;
      pieces = 0;
      for (let r = await reader.read(); !r.done; r = await reader.read()) {
        bytes += r.value.length;
        pieces++;
      }
    });
    console.log(`      ${status}: ${(bytes / 1024).toFixed(0)} KB (${(bytes / 1024 / 1024).toFixed(2)} MB) in ${pieces} pieces`);
    await time(`the results' export, "a", ${format} (catalogResultsExport)`, async () => {
      bytes = Buffer.byteLength((await catalogResultsExport(SEED_IDS.userLukasz, unlocked, readable, { ...everything, q: "a", tab: "search" }, format, when))?.text ?? "");
    });
    console.log(`      ${(bytes / 1024).toFixed(0)} KB`);
  }
  // slice 42, step 6: the organization's tags (names only, every workspace) and a save's work before its transaction
  // (the state read through the catalog's port, the command), then the store's write of the one row
  const entries = once.snapshots.reduce((n, s) => n + ((s.modules as unknown as Record<string, readonly unknown[]>).catalog_entry ?? []).length, 0);
  console.log(`    ${entries.toLocaleString("en")} catalog entries`);
  let tags = 0;
  await time("the organization's suggestions (catalog.organizationSuggestions)", async () => (tags = (await store.catalog.organizationSuggestions(SEED_IDS.userLukasz, unlocked, SEED_IDS.orgInfoMate, "catalog_entry")).tags.length));
  console.log(`      ${tags.toLocaleString("en")} entries' tag lists`);
  if (side === "local adapter" && retail && customer) {
    const ref = `entity:${retail.workspace.id}:${customer.id}`;
    let n = 0;
    const ctx = (): CommandContext => ({ actorId: SEED_IDS.userLukasz, now: new Date().toISOString(), newId: () => uuidv7() });
    await time("a save's state and command (catalogEntryState, saveCatalogEntry)", async () => {
      const state = (await catalogEntryState(raw, SEED_IDS.userLukasz, unlocked, SEED_IDS.orgInfoMate, ref, null))!;
      const r = saveCatalogEntry(ctx(), { ...state, knownVersion: state.current?.version ?? null }, { description: `Saved ${n++}.`, examples: [], tags: "Core, Finance" });
      if (!r.ok) throw new Error(r.error.message);
    });
    await time("a save with the local adapter's write (the file written whole)", async () => {
      const state = (await catalogEntryState(raw, SEED_IDS.userLukasz, unlocked, SEED_IDS.orgInfoMate, ref, null))!;
      const r = saveCatalogEntry(ctx(), { ...state, knownVersion: state.current?.version ?? null }, { description: `Written ${n++}.`, examples: [], tags: "Core" });
      if (!r.ok) throw new Error(r.error.message);
      await raw.apply(r.writeSet);
    });
  }
  for (const [label, ref] of drawers) {
    let lineage = 0;
    let md = 0;
    await time(`the item's Markdown, ${label} (catalogItemExport)`, async () => {
      md = Buffer.byteLength((await catalogItemExport(SEED_IDS.userLukasz, unlocked, readable, SEED_IDS.orgInfoMate, ref, when))?.text ?? "");
    });
    console.log(`      ${(md / 1024).toFixed(0)} KB`);
    await time(`the drawer with Lineage and Impact, ${label} (catalogItemView)`, async () => {
      const v = await catalogItemView(SEED_IDS.userLukasz, unlocked, readable, SEED_IDS.orgInfoMate, ref);
      lineage = (v?.lineage?.layers.length ?? 0) + (v?.impact?.layers.length ?? 0);
    });
    console.log(`      ${lineage} layers`);
  }
}

async function main() {
  process.env.INFOMAPPER_TIMING = "1";
  const pg = process.env.BENCH_PG;
  if (pg) assertLocalDatabase(pg);
  const perf = 2_713;
  for (const [label, items] of [["4,871 items", MODEL_ITEMS], ["four times that", 4 * MODEL_ITEMS]] as const) {
    const n = Math.ceil(items / perf);
    console.log(`\n== ${label}: ${n} workspaces like "Performance test", with the demo's`);
    const db = model(n);
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "im-bench-catalog-"));
    try {
      const file = path.join(tmp, "db.json");
      fs.writeFileSync(file, JSON.stringify(db));
      // the composition root's store (`getDataStore`) on the temporary copy only, never .data/dev-db.json
      process.env.INFOMAPPER_DEV_DB = file;
      delete process.env.INFOMAPPER_DATA;
      await measure("local adapter", createLocalDataStore(file, STORE_SCHEMA));
      if (pg) {
        await preparePostgres(pg, db);
        process.env.INFOMAPPER_DATABASE_URL = pg;
        process.env.INFOMAPPER_DATA = "postgres";
        const { createPostgresDataStore } = await import("../src/data/postgres/store");
        const { getPool } = await import("../src/data/postgres/pool");
        await measure("Postgres", createPostgresDataStore(STORE_SCHEMA));
        await getPool().end();
        delete (globalThis as { __infomapperPgPool?: unknown }).__infomapperPgPool;
      }
    } finally {
      delete process.env.INFOMAPPER_DATA;
      delete process.env.INFOMAPPER_DEV_DB;
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
}

void main();
