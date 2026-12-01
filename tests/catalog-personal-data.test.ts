// Personal data (slice 42, S42-03, step 1's C7 a): S40-04's rule moved out of the condition layer `pii` into one function
// (`personalDataRule`). The reference below is the condition's code as it stood on `dev` at `e863dfe`
// (`conditions.ts:223-236`), copied unchanged: the function answers the same for every item of the full demo, with
// InfoCube on and off, and the condition "has personal data" still reads it.

import { describe, expect, it } from "vitest";
import { CATALOG_TABLES, catalogLineage, workspaceCatalogItems } from "@/compose/catalog";
import { addSeedDemoData } from "@/compose/seed";
import { buildSeed, SEED_IDS } from "@/data/local/seed";
import type { CatalogItem } from "@/domain/catalog/items";
import type { Uuid } from "@/domain/ids";
import { classificationIndex } from "@/domain/model/classifications";
import { workspaceSnapshotOf, type StoredRows, type WorkspaceSnapshot } from "@/domain/model/workspace-model";
import type { ModuleTable } from "@/domain/types";
import { workspaceItemLayers } from "@/modules/infocatalog/domain/conditions";
import { personalDataRule } from "@/modules/infocatalog/domain/personal-data";

const AT = "2026-12-01T10:00:00.000Z";
const db = buildSeed(new Date(AT));
addSeedDemoData(db, AT);
const rows = db as unknown as Record<string, unknown[]>;
const modules = Object.fromEntries(CATALOG_TABLES.map((t) => [t, rows[t] ?? []])) as never;
const snapshotOf = (ws: string, over: Partial<Record<string, unknown>> = {}) =>
  workspaceSnapshotOf<ModuleTable>({ ...db, ...over } as unknown as StoredRows, ws, modules)!;

/** S40-04's rule as `workspaceItemLayers` computed it before slice 42, unchanged. */
function reference(snapshot: WorkspaceSnapshot<ModuleTable>, items: readonly CatalogItem[]): Map<string, boolean | null> {
  const m = snapshot.model;
  const lineage = catalogLineage(snapshot);
  const l = lineage.requirements.lookup;
  const ENTITY_KINDS: ReadonlySet<string> = new Set(["entity", "fact", "dimension"]);
  const ATTRIBUTE_KINDS: ReadonlySet<string> = new Set(["attribute", "measure", "key"]);
  const PII_KINDS: ReadonlySet<string> = new Set([...ENTITY_KINDS, ...ATTRIBUTE_KINDS, "concept", "source_column", "source_table", "mapping", "cube_mapping"]);
  const entities = new Map(m.entities.filter((e) => e.deleted_at === null).map((e) => [e.id, e]));
  const conceptEntities = new Map<Uuid, Uuid[]>();
  for (const e of entities.values()) (conceptEntities.get(e.concept_id) ?? conceptEntities.set(e.concept_id, []).get(e.concept_id)!).push(e.id);
  const classes = classificationIndex(m.classifications, m.classificationLinks);
  const columnPii = (id: Uuid) => classes.has(id, "PII");
  const attributePii = (id: Uuid) => !!l.attribute.get(id)?.is_pii;
  const entityPii = (id: Uuid) => (l.attributesOf.get(id) ?? []).some((a) => a.is_pii);
  const feedTarget = new Map<Uuid, { target: Uuid; inputs: readonly Uuid[] }>();
  for (const a of l.attribute.keys()) for (const f of l.feedsOf(a)) feedTarget.set(f.id, { target: a, inputs: f.inputs });
  const out = new Map<string, boolean | null>();
  for (const item of items) {
    const target = lineage.target(item);
    const kind = item.kind;
    const entityIds = ENTITY_KINDS.has(kind) && target ? [target.id] : kind === "concept" ? (conceptEntities.get(item.id) ?? []) : ATTRIBUTE_KINDS.has(kind) && target ? [l.attribute.get(target.id)?.entity_id].filter((x): x is Uuid => !!x) : [];
    let pii: boolean | null = null;
    if (PII_KINDS.has(kind) && (target || kind === "source_column" || kind === "source_table")) {
      if (ATTRIBUTE_KINDS.has(kind)) pii = target ? attributePii(target.id) : false;
      else if (ENTITY_KINDS.has(kind) || kind === "concept") pii = entityIds.some(entityPii);
      else if (kind === "source_column") pii = columnPii(item.id);
      else if (kind === "source_table") pii = (l.columnsOf.get(item.id) ?? []).some((c) => columnPii(c.id));
      else if (kind === "mapping") {
        const x = l.mapping.get(item.id);
        pii = !!x && (attributePii(x.attribute_id) || (l.inputsOf.get(x.id) ?? []).some((c) => columnPii(c.id)));
      } else if (kind === "cube_mapping" && target?.kind === "feed") {
        const f = feedTarget.get(target.id);
        pii = !!f && (attributePii(f.target) || f.inputs.some(attributePii));
      }
    }
    out.set(`${item.kind}:${item.id}`, pii);
  }
  return out;
}

const cases: [string, WorkspaceSnapshot<ModuleTable>][] = [
  ["Retail Co – DWH with InfoCube on", snapshotOf(SEED_IDS.wsRetailDwh)],
  ["Retail Co – DWH with InfoCube off", snapshotOf(SEED_IDS.wsRetailDwh, { workspace: (db.workspace as { id: string }[]).map((w) => ({ ...w, infocube: false })) })],
];

describe("one rule for personal data (C7 a)", () => {
  for (const [name, snapshot] of cases) {
    it(`answers as the condition's code did, for every item (${name})`, () => {
      const items = workspaceCatalogItems(snapshot);
      const lineage = catalogLineage(snapshot);
      const rule = personalDataRule(snapshot, { lookup: lineage.requirements.lookup, target: lineage.target });
      const before = reference(snapshot, items);
      const kinds = new Set<string>();
      for (const item of items) {
        expect(rule(item), `${item.kind} ${item.name}`).toBe(before.get(`${item.kind}:${item.id}`));
        if (rule(item)) kinds.add(item.kind);
      }
      // the demo has personal data on these kinds; a source system is never asked
      expect([...kinds].sort()).toEqual(expect.arrayContaining(["attribute", "entity", "concept", "source_column", "source_table", "mapping"]));
      for (const item of items.filter((i) => i.kind === "source_system")) expect(rule(item)).toBeNull();
    });
  }

  it("is what the condition layer 'pii' reads", () => {
    const snapshot = cases[0]![1];
    const items = workspaceCatalogItems(snapshot);
    const lineage = catalogLineage(snapshot);
    const layers = workspaceItemLayers(snapshot, items, { index: lineage.index, lookup: lineage.requirements.lookup, target: lineage.target }, new Map());
    const rule = personalDataRule(snapshot, { lookup: lineage.requirements.lookup, target: lineage.target });
    for (const item of items) expect(layers.get(`${item.workspaceId}:${item.kind}:${item.id}`)?.pii, `${item.kind} ${item.name}`).toBe(rule(item));
  });
});
