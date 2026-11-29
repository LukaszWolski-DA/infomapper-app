// The drawer's Lineage and Impact as plain data (slice 40, step 3, S40-01, S40-02): the layers in the prototype's order,
// the nodes' names and the items they open (C3), the item highlighted, "DQ rule", the limits with "+{n} more", the
// summary's singular forms, and a reader without a role (no documents).

import { describe, expect, it } from "vitest";
import { CATALOG_TABLES, catalogAnchorDocuments, catalogLineage, workspaceCatalogItems } from "@/compose/catalog";
import { documentStateFor } from "@/compose/documents";
import { STORE_SCHEMA } from "@/compose/tables";
import { addSeedDemoData } from "@/compose/seed";
import { buildSeed, SEED_IDS } from "@/data/local/seed";
import { addLargeWorkspace, LARGE_IDS } from "@/data/local/seed-large";
import type { DevDb } from "@/data/local/schema";
import { canvasesShowing } from "@/domain/catalog/canvases";
import type { CatalogItem } from "@/domain/catalog/items";
import { workspaceSnapshotOf, type StoredRows, type WorkspaceSnapshot } from "@/domain/model/workspace-model";
import type { ModuleTable, WorkspaceMember } from "@/domain/types";
import { IMPACT_LIMIT, impactSummary, LINEAGE_LIMIT, lineageViews } from "@/modules/infocatalog/domain/lineage-view";

const AT = "2026-11-28T10:00:00.000Z";
const snapshotOf = (db: DevDb, workspaceId: string): WorkspaceSnapshot<ModuleTable> => {
  const rows = db as unknown as Record<string, unknown[]>;
  return workspaceSnapshotOf<ModuleTable>(db as unknown as StoredRows, workspaceId, Object.fromEntries(CATALOG_TABLES.map((t) => [t, rows[t] ?? []])) as never)!;
};
const db = buildSeed(new Date(AT));
addSeedDemoData(db, AT);
addLargeWorkspace(db, AT, STORE_SCHEMA);
const retail = snapshotOf(db, SEED_IDS.wsRetailDwh);
const lukasz = retail.members.find((m) => m.user_id === SEED_IDS.userLukasz) as WorkspaceMember;

const views = (snapshot: WorkspaceSnapshot<ModuleTable>, item: CatalogItem, member: WorkspaceMember | null = lukasz) => {
  const state = documentStateFor(snapshot);
  return lineageViews({
    snapshot,
    item,
    lineage: catalogLineage(snapshot, state.requirements),
    canvasesShowing: (anchors) => canvasesShowing(snapshot, { ...item, anchors, open: undefined }),
    documentsIncluding: (anchors) => catalogAnchorDocuments(state, anchors, { userId: SEED_IDS.userLukasz, member }),
  });
};
const items = workspaceCatalogItems(retail);
const find = (kind: string, name: string) => items.find((i) => i.kind === kind && i.name === name)!;
const labels = (layer: { chips: readonly { label: string }[] } | undefined) => layer?.chips.map((c) => c.label) ?? [];

describe("Lineage in the drawer (S40-01)", () => {
  it("Customer: the layers in order, the entity highlighted, REQ-103 marked as a DQ rule", () => {
    const { lineage } = views(retail, find("entity", "Customer"));
    expect(lineage!.layers.map((l) => l.key)).toEqual(["tables", "columns", "attributes", "entities", "dimensional", "requirements"]);
    const entities = lineage!.layers.find((l) => l.key === "entities")!;
    expect(entities.chips.find((c) => c.label === "Customer")!.current).toBe(true);
    expect(labels(lineage!.layers.find((l) => l.key === "tables"))).toEqual(["CRM · customers", "WEB · web_users"]);
    const reqs = lineage!.layers.find((l) => l.key === "requirements")!;
    expect(reqs.chips.find((c) => c.label.startsWith("REQ-103"))!.dq).toBe(true);
    expect(reqs.chips.find((c) => c.label.startsWith("REQ-102"))!.dq).toBeUndefined();
  });

  it("a dimension attribute's node reads {Dim}.{attribute} and opens its dimension (C3); a measure opens itself", () => {
    const { lineage } = views(retail, find("attribute", "segment_code"));
    const dim = lineage!.layers.find((l) => l.key === "dimensional")!;
    const chip = dim.chips.find((c) => c.label === "Dim Customer.segment_code")!;
    expect(chip.ref).toEqual({ kind: "dimension", id: find("dimension", "Dim Customer").id });
    expect(labels(lineage!.layers.find((l) => l.key === "requirements"))).toEqual(["REQ-210 Net sales by customer segment and month"]);
  });

  it("a column of REQ-210's chain: up to it through the star", () => {
    const { lineage } = views(retail, find("requirement", "REQ-210 Net sales by customer segment and month"));
    expect(labels(lineage!.layers.find((l) => l.key === "requirements"))).toEqual(["REQ-210 Net sales by customer segment and month"]);
    expect(lineage!.layers.find((l) => l.key === "requirements")!.chips[0]!.current).toBe(true);
    expect(labels(lineage!.layers.find((l) => l.key === "dimensional"))).toEqual(expect.arrayContaining(["Fact Sales.net_amount", "Dim Customer.segment_code", "Dim Date.month"]));
  });

  it("nothing: an item no path touches has no layer (the empty text)", () => {
    const { lineage } = views(retail, find("attribute", "country_name"));
    expect(lineage).not.toBeNull();
    const unconnected = items.find((i) => i.kind === "attribute" && views(retail, i).lineage!.layers.length === 0);
    expect(unconnected).toBeDefined();
  });

  it("no Lineage and no Impact for a classification or a stereotype (C5)", () => {
    expect(views(retail, items.find((i) => i.kind === "classification")!)).toEqual({ lineage: null, impact: null });
    expect(views(retail, items.find((i) => i.kind === "stereotype")!)).toEqual({ lineage: null, impact: null });
  });

  it("a big entity: the first 12, then +{n} more", () => {
    const large = snapshotOf(db, LARGE_IDS.workspace);
    const largeItems = workspaceCatalogItems(large);
    const counts = new Map<string, number>();
    for (const a of large.model.attributes) counts.set(a.entity_id, (counts.get(a.entity_id) ?? 0) + 1);
    const [entityId] = [...counts].sort((a, b) => b[1] - a[1])[0]!;
    const { lineage } = views(large, largeItems.find((i) => i.kind === "entity" && i.id === entityId)!);
    const attributes = lineage!.layers.find((l) => l.key === "attributes")!;
    expect(attributes.chips).toHaveLength(LINEAGE_LIMIT);
    expect(attributes.more).toBe(attributes.count - LINEAGE_LIMIT);
    expect(attributes.more).toBeGreaterThan(0);
  });
});

describe("Impact in the drawer (S40-02)", () => {
  it("customers.email_addr: the attribute it fills, Customer, the requirements, the canvases and the documents", () => {
    const { impact } = views(retail, items.find((i) => i.kind === "source_column" && i.name === "email_addr")!);
    expect(impact!.layers.map((l) => l.key)).toEqual(["fed", "entities", "requirements", "canvases", "documents"]);
    expect(labels(impact!.layers.find((l) => l.key === "fed"))).toEqual(["Customer.email"]);
    expect(labels(impact!.layers.find((l) => l.key === "requirements")).map((x) => x.split(" ")[0])).toEqual(["REQ-101", "REQ-102", "REQ-103", "REQ-105"]);
    expect(impact!.layers.find((l) => l.key === "canvases")!.chips.every((c) => c.canvas && c.ref === null)).toBe(true);
    expect(impact!.layers.find((l) => l.key === "documents")!.count).toBeGreaterThan(0);
    expect(impact!.total).toBe(impact!.layers.reduce((n, l) => n + l.count, 0));
  });

  it("a reader without a role: the same layers but no documents", () => {
    const { impact } = views(retail, items.find((i) => i.kind === "source_column" && i.name === "email_addr")!, null);
    expect(impact!.layers.map((l) => l.key)).toEqual(["fed", "entities", "requirements", "canvases"]);
  });

  it("an entity: its relationships; the first 10 per layer", () => {
    const { impact } = views(retail, find("entity", "Customer"));
    expect(labels(impact!.layers.find((l) => l.key === "relationships"))).toEqual(["Customer places Sales Order", "Customer lives at Customer Address"]);
    for (const l of impact!.layers) expect(l.chips.length).toBeLessThanOrEqual(IMPACT_LIMIT);
  });

  it("no Impact for a requirement or a relationship", () => {
    expect(views(retail, find("requirement", "REQ-101 Single view of the customer")).impact).toBeNull();
    expect(views(retail, items.find((i) => i.kind === "relationship")!).impact).toBeNull();
  });

  it("the summary's singular and plural forms", () => {
    expect(impactSummary(1, 1)).toBe("If it changes, 1 object in 1 layer may be affected.");
    expect(impactSummary(12, 3)).toBe("If it changes, 12 objects in 3 layers may be affected.");
    expect(impactSummary(1_204, 2)).toBe("If it changes, 1,204 objects in 2 layers may be affected.");
  });
});
