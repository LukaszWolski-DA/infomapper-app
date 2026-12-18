// The lineage on the demo (slice 40, step 2): acceptance Q4's examples through InfoCatalog's composition
// (`catalogLineage`: the feeds from InfoCube's contribution, InfoMapper's and InfoCube's kinds, C3, C5), InfoDocumenter's
// documents over several anchors (§ 2.3), and Q2: Traceability gives the same answer as the lineage's requirements,
// over the demo's documents and the large model.

import { describe, expect, it } from "vitest";
import { CATALOG_TABLES, catalogAnchorDocuments, catalogDocuments, catalogLineage, workspaceCatalogItems } from "@/compose/catalog";
import { documentStateFor } from "@/compose/documents";
import { addSeedDemoData } from "@/compose/seed";
import { buildSeed, SEED_IDS } from "@/data/local/seed";
import { addLargeWorkspace, LARGE_IDS } from "@/data/local/seed-large";
import type { DevDb } from "@/data/local/schema";
import type { DocNode, DocRuns } from "@/domain/document/content";
import type { SectionBuildInput } from "@/domain/document/sections";
import type { DocumentState } from "@/domain/document/state";
import { workspaceSnapshotOf, type StoredRows, type WorkspaceSnapshot } from "@/domain/model/workspace-model";
import type { ModuleTable, WorkspaceMember } from "@/domain/types";
import { attributeLabel } from "@/modules/infodocumenter/domain/parts";
import { sectionScopeOf } from "@/modules/infodocumenter/domain/scope";
import { TRACE_DEFAULTS } from "@/modules/infodocumenter/domain/sections";
import { buildTrace } from "@/modules/infodocumenter/domain/sections-requirements";
import type { DocumentDefinition, DocumentScope } from "@/modules/infodocumenter/domain/types";

const AT = "2026-11-28T10:00:00.000Z";
const snapshotOf = (db: DevDb, workspaceId: string): WorkspaceSnapshot<ModuleTable> => {
  const rows = db as unknown as Record<string, unknown[]>;
  const modules = Object.fromEntries(CATALOG_TABLES.map((t) => [t, rows[t] ?? []])) as never;
  return workspaceSnapshotOf<ModuleTable>(db as unknown as StoredRows, workspaceId, modules)!;
};

const db = buildSeed(new Date(AT));
addSeedDemoData(db, AT);
const retail = snapshotOf(db, SEED_IDS.wsRetailDwh);
const lineage = catalogLineage(retail);
const m = retail.model;
const entityId = (name: string) => m.entities.find((e) => e.name === name && e.deleted_at === null)!.id;
const attributeId = (entity: string, name: string) => m.attributes.find((a) => a.entity_id === entityId(entity) && a.name === name && a.deleted_at === null)!.id;
const columnId = (table: string, name: string) => {
  const t = m.sourceTables.find((x) => x.name === table)!;
  return m.sourceColumns.find((c) => c.source_table_id === t.id && c.name === name)!.id;
};
const keyOf = new Map(retail.requirements.map((r) => [r.id, r.key]));
const keys = (ids: readonly string[]) => ids.map((id) => keyOf.get(id)).sort();
const reqsOf = (kind: "attribute" | "entity" | "source_column" | "relationship", id: string) => keys(lineage.index.requirementsOf({ kind, id }));

describe("Q4: the requirements by the scope (C1), on the demo", () => {
  it("Customer.email: REQ-102, 103 and 105, not REQ-101 (an entity link brings no attributes)", () => {
    expect(reqsOf("attribute", attributeId("Customer", "email"))).toEqual(["REQ-102", "REQ-103", "REQ-105"]);
  });

  it("the columns that fill it, any status, the same", () => {
    expect(reqsOf("source_column", columnId("customers", "email_addr"))).toEqual(["REQ-102", "REQ-103", "REQ-105"]);
    // web_users.email → Customer.email is a draft
    expect(reqsOf("source_column", columnId("web_users", "email"))).toEqual(["REQ-102", "REQ-103", "REQ-105"]);
  });

  it("Customer.segment_code: REQ-210 through Dim Customer.segment_code's feed, not REQ-101", () => {
    expect(reqsOf("attribute", attributeId("Customer", "segment_code"))).toEqual(["REQ-210"]);
  });

  it("Order Line.quantity: REQ-104 and REQ-210 (net_amount's calculation reads Fact Sales.quantity, fed from it)", () => {
    expect(reqsOf("attribute", attributeId("Order Line", "quantity"))).toEqual(["REQ-104", "REQ-210"]);
  });

  it("the entity Customer: REQ-101 to 105 and REQ-210", () => {
    expect(reqsOf("entity", entityId("Customer"))).toEqual(["REQ-101", "REQ-102", "REQ-103", "REQ-105", "REQ-210"]);
  });

  it("Customer places Sales Order: either entity's", () => {
    const rel = m.relationships.find((r) => r.from_entity_id === entityId("Customer") && r.to_entity_id === entityId("Sales Order"))!;
    expect(reqsOf("relationship", rel.id)).toEqual(["REQ-101", "REQ-102", "REQ-103", "REQ-104", "REQ-105", "REQ-210"]);
  });

  it("Dim Date.month (unfed): REQ-210, with no source", () => {
    const month = attributeId("Dim Date", "month");
    expect(reqsOf("attribute", month)).toEqual(["REQ-210"]);
    const l = lineage.index.lineageOf({ kind: "attribute", id: month })!;
    expect([l.tables, l.columns, l.attributes]).toEqual([[], [], []]);
    expect(l.dimensional).toEqual([month]);
  });
});

describe("the lineage and the impact on the demo", () => {
  it("customers.email_addr: the source, Customer.email, the requirements; § 2.4's impact adds REQ-101", () => {
    const col = columnId("customers", "email_addr");
    const l = lineage.index.lineageOf({ kind: "source_column", id: col })!;
    expect(l.attributes).toEqual([attributeId("Customer", "email")]);
    expect(l.entities).toEqual([entityId("Customer")]);
    expect(l.touched).toBe(true);
    const i = lineage.index.impactOf({ kind: "source_column", id: col })!;
    expect(i.attributes).toEqual([attributeId("Customer", "email")]);
    expect(keys(i.requirements)).toEqual(["REQ-101", "REQ-102", "REQ-103", "REQ-105"]);
  });

  it("Order Line.quantity feeds Fact Sales.quantity and, through its calculation, net_amount", () => {
    const i = lineage.index.impactOf({ kind: "attribute", id: attributeId("Order Line", "quantity") })!;
    expect(i.dimensional).toEqual(expect.arrayContaining([attributeId("Fact Sales", "quantity"), attributeId("Fact Sales", "net_amount")]));
    expect(i.entities).toContain(entityId("Fact Sales"));
  });

  it("Customer's systems are CRM and WEB", () => {
    const names = lineage.index.systemsOf({ kind: "entity", id: entityId("Customer") }).map((id) => m.sourceSystems.find((s) => s.id === id)!.name);
    expect(names).toEqual(["CRM", "WEB"]);
  });
});

describe("the catalog's lineage kinds (C3, C5)", () => {
  const items = workspaceCatalogItems(retail);
  const item = (kind: string, name: string) => items.find((i) => i.kind === kind && i.name === name)!;

  it("an item as its target: a fact as an entity, a measure as an attribute, a dimensional mapping as a feed; none for a classification", () => {
    expect(lineage.target(item("entity", "Customer"))).toEqual({ kind: "entity", id: entityId("Customer") });
    expect(lineage.target(item("fact", "Fact Sales"))).toEqual({ kind: "entity", id: entityId("Fact Sales") });
    const measure = items.find((i) => i.kind === "measure" && i.name === "net_amount")!;
    expect(lineage.target(measure)).toEqual({ kind: "attribute", id: attributeId("Fact Sales", "net_amount") });
    const cubeMapping = items.find((i) => i.kind === "cube_mapping")!;
    expect(lineage.target(cubeMapping)).toEqual({ kind: "feed", id: cubeMapping.id });
    expect(lineage.target(items.find((i) => i.kind === "classification")!)).toBeNull();
    expect(lineage.target(items.find((i) => i.kind === "stereotype")!)).toBeNull();
  });

  it("a node as the item it opens: a measure, else the dimension (C3); every ref is an item the catalog has", () => {
    const measure = items.find((i) => i.kind === "measure" && i.name === "net_amount")!;
    expect(lineage.ref({ kind: "attribute", id: attributeId("Fact Sales", "net_amount") })).toEqual({ kind: "measure", id: measure.id });
    expect(lineage.ref({ kind: "attribute", id: attributeId("Dim Date", "month") })).toEqual({ kind: "dimension", id: entityId("Dim Date") });
    expect(lineage.ref({ kind: "entity", id: entityId("Fact Sales") })).toEqual({ kind: "fact", id: entityId("Fact Sales") });
    expect(lineage.ref({ kind: "attribute", id: attributeId("Customer", "email") })).toEqual({ kind: "attribute", id: attributeId("Customer", "email") });
    const known = new Set(items.map((i) => `${i.kind}:${i.id}`));
    for (const a of m.attributes.filter((x) => x.deleted_at === null)) {
      const ref = lineage.ref({ kind: "attribute", id: a.id });
      expect(ref && known.has(`${ref.kind}:${ref.id}`)).toBe(true);
    }
    const feeds = (retail.modules as unknown as { cube_mapping: { id: string; deleted_at: string | null }[] }).cube_mapping.filter((x) => x.deleted_at === null);
    expect(feeds.length).toBeGreaterThan(10);
    for (const { id } of feeds) {
      const ref = lineage.ref({ kind: "feed", id })!;
      expect(known.has(`${ref.kind}:${ref.id}`)).toBe(true);
    }
  });

  it("with InfoCube off there is no feed and no module node", () => {
    const offDb = buildSeed(new Date(AT));
    addSeedDemoData(offDb, AT);
    const ws = offDb.workspace.find((w) => w.id === SEED_IDS.wsRetailDwh)!;
    ws.infocube = false;
    const off = catalogLineage(snapshotOf(offDb, SEED_IDS.wsRetailDwh));
    expect(keys(off.index.requirementsOf({ kind: "attribute", id: attributeId("Customer", "segment_code") }))).toEqual([]);
    expect(off.ref({ kind: "entity", id: entityId("Fact Sales") })).toBeNull();
  });
});

describe("the documents over several anchors (§ 2.3)", () => {
  const lukasz = retail.members.find((x) => x.user_id === SEED_IDS.userLukasz) as WorkspaceMember;
  const viewer = { userId: SEED_IDS.userLukasz, member: lukasz };
  const state = documentStateFor(retail);
  const items = workspaceCatalogItems(retail);

  it("equals the union of each anchor's documents by documentsIncluding's rule", () => {
    const customer = items.find((i) => i.kind === "entity" && i.name === "Customer")!;
    const order = items.find((i) => i.kind === "entity" && i.name === "Sales Order")!;
    const table = items.find((i) => i.kind === "source_table" && i.name === "order_header")!;
    const union = new Set([customer, order, table].flatMap((i) => catalogDocuments(retail, i, viewer).map((d) => d.id)));
    const anchors = { entities: [customer.id, order.id], tables: [table.id] };
    expect(new Set(catalogAnchorDocuments(state, anchors, viewer).map((d) => d.id))).toEqual(union);
    expect(union.size).toBeGreaterThan(0);
  });

  it("gives none without a role, and none for no anchor", () => {
    const anchors = { entities: [entityId("Customer")], tables: [] };
    expect(catalogAnchorDocuments(state, anchors, { userId: SEED_IDS.userLukasz, member: null })).toEqual([]);
    expect(catalogAnchorDocuments(state, { entities: [], tables: [] }, viewer)).toEqual([]);
  });
});

// ---- Q2: Traceability gives the same answer ----

const runText = (runs: DocRuns): string => runs.map((r) => r.text).join("");
const WHOLE: DocumentScope = { projects: [], concepts: [], logical: true, dimensional: true, mappings: "all" };

/** Traceability's (requirement key, attribute) pairs, from the section as a document builds it (the matrix layout). */
function tracePairs(state: DocumentState<ModuleTable>, scope: DocumentScope, options: Record<string, unknown>): string[] {
  const sectionScope = sectionScopeOf(scope, state.snapshot);
  const nodes = buildTrace({ state, scope: sectionScope, options: { ...TRACE_DEFAULTS, ...options, layout: "matrix" }, language: "en" } as unknown as SectionBuildInput);
  const table = nodes.find((n): n is Extract<DocNode, { kind: "table" }> => n.kind === "table");
  if (!table) return [];
  let key = "";
  return table.rows.map((row) => {
    const first = runText(row.cells[0]!).trim();
    if (first) key = first.split(" ")[0]!;
    return `${key} ${runText(row.cells[1]!)}`;
  }).sort();
}

/** The same pairs from the lineage: each requirement that concerns each attribute (C1), by Traceability's own filters. */
function lineagePairs(state: DocumentState<ModuleTable>, l: ReturnType<typeof catalogLineage>, scope: DocumentScope, onlyScope: boolean): string[] {
  const sectionScope = sectionScopeOf(scope, state.snapshot);
  const shown = new Set(state.requirements.requirements.filter((r) => r.kind !== "non_functional").map((r) => r.id));
  if (onlyScope)
    for (const id of [...shown]) if (![...state.requirements.scope(id).entities].some((e) => sectionScope.entityIds.has(e))) shown.delete(id);
  const out: string[] = [];
  for (const a of state.lookup.attribute.values()) {
    if (!sectionScope.entityIds.has(a.entity_id)) continue;
    for (const r of l.index.requirementsOf({ kind: "attribute", id: a.id })) if (shown.has(r)) out.push(`${state.requirements.byId.get(r)!.key} ${attributeLabel(state, a.id)}`);
  }
  return out.sort();
}

describe("Q2: Traceability and the lineage give the same answer", () => {
  it("on the demo: the whole model, and each demo document's own scope, with and without 'only in scope'", () => {
    const state = documentStateFor(retail);
    const pairs = tracePairs(state, WHOLE, { onlyScope: false });
    expect(pairs.length).toBeGreaterThan(10);
    expect(lineagePairs(state, lineage, WHOLE, false)).toEqual(pairs);
    // the demo's documents hold no Traceability section: each one's scope is the one such a section would read
    const documents = (retail.modules as unknown as { document_definition: DocumentDefinition[] }).document_definition.filter((d) => d.deleted_at === null && d.workspace_id === retail.workspace.id);
    expect(documents.length).toBeGreaterThan(1);
    for (const d of documents)
      for (const onlyScope of [true, false]) expect(lineagePairs(state, lineage, d.scope, onlyScope)).toEqual(tracePairs(state, d.scope, { onlyScope }));
  });

  it("on the large model (Performance test with its requirement cards)", () => {
    const large = buildSeed(new Date(AT));
    addLargeWorkspace(large, AT);
    const snapshot = snapshotOf(large, LARGE_IDS.workspace);
    const state = documentStateFor(snapshot);
    const pairs = tracePairs(state, WHOLE, { onlyScope: false });
    expect(pairs.length).toBeGreaterThan(50);
    expect(lineagePairs(state, catalogLineage(snapshot), WHOLE, false)).toEqual(pairs);
  });
});

describe("steps (slice 64, D-T2): up and down together reach exactly the lineage's cards", () => {
  const union = (snapshot: WorkspaceSnapshot<ModuleTable>) => {
    const index = catalogLineage(snapshot).index;
    let checked = 0;
    let reachedFar = 0;
    const starts = [
      ...snapshot.model.entities.filter((e) => e.deleted_at === null).map((e) => ({ kind: "entity" as const, id: e.id })),
      ...snapshot.model.sourceTables.filter((t) => t.deleted_at === null).map((t) => ({ kind: "source_table" as const, id: t.id })),
    ];
    for (const start of starts) {
      const up = index.stepsOf(start, "up")!;
      const down = index.stepsOf(start, "down")!;
      const lin = index.lineageOf(start)!;
      const entities = new Set([...up.entities, ...down.entities].map((x) => x.id));
      const tables = new Set([...up.tables, ...down.tables].map((x) => x.id));
      if (start.kind === "entity") entities.add(start.id);
      else tables.add(start.id);
      expect([...entities].sort(), `${start.kind} ${start.id}`).toEqual([...lin.entities].sort());
      expect([...tables].sort(), `${start.kind} ${start.id}`).toEqual([...lin.tables].sort());
      // one step is the chain's distance 1
      for (const dir of ["up", "down"] as const) {
        const one = index.stepsOf(start, dir, { oneStep: true })!;
        const all = dir === "up" ? up : down;
        expect(one.entities).toEqual(all.entities.filter((x) => x.distance === 1));
        expect(one.tables).toEqual(all.tables.filter((x) => x.distance === 1));
      }
      if ([...up.entities, ...up.tables, ...down.entities].some((x) => x.distance > 1)) reachedFar++;
      checked++;
    }
    return { checked, reachedFar };
  };

  it("on the demo, every entity and table; some chains are longer than one step (the star)", () => {
    const { checked, reachedFar } = union(retail);
    expect(checked).toBeGreaterThan(15);
    expect(reachedFar).toBeGreaterThan(0);
  });

  it("on Performance test", () => {
    const large = buildSeed(new Date(AT));
    addLargeWorkspace(large, AT);
    expect(union(snapshotOf(large, LARGE_IDS.workspace)).checked).toBeGreaterThan(50);
  });
});
