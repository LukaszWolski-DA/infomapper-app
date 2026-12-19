// «Add context…» (slice 64, AC-6, AC-7; D-S4, D-S6, D-S11, D-T2 to D-T4): the plan on the demo and the help's example for
// every start and every option, through AD-42's one lineage function, and its placement without overlaps.

import { describe, expect, it } from "vitest";
import { catalogLineage, CATALOG_TABLES } from "@/compose/catalog";
import { exampleSnapshot } from "@/compose/help-figures";
import { addSeedDemoData } from "@/compose/seed";
import { buildSeed, SEED_IDS } from "@/data/local/seed";
import { contextLayout, type ContextLayoutInput } from "@/domain/canvas/context";
import { CARD_W, type Rect } from "@/domain/canvas/geometry";
import type { Uuid } from "@/domain/ids";
import {
  CONTEXT_FAR,
  CONTEXT_LINEAGE,
  CONTEXT_REQUIREMENTS,
  contextDefaults,
  contextGroups,
  type ContextGroups,
  type ContextInput,
  type ContextOptions,
} from "@/domain/model/context";
import { workspaceSnapshotOf, type StoredRows, type WorkspaceSnapshot } from "@/domain/model/workspace-model";
import type { ModuleTable } from "@/domain/types";

const AT = "2026-12-18T10:00:00.000Z";
const db = buildSeed(new Date(AT));
addSeedDemoData(db, AT);
const rows = db as unknown as Record<string, unknown[]>;
const retail = workspaceSnapshotOf<ModuleTable>(db as unknown as StoredRows, SEED_IDS.wsRetailDwh, Object.fromEntries(CATALOG_TABLES.map((t) => [t, rows[t] ?? []])) as never)!;

const H = 140;
const REQ_H = 100;

const ALL_OPTIONS: ContextOptions[] = CONTEXT_LINEAGE.flatMap((lineage) =>
  CONTEXT_FAR.flatMap((far) => [false, true].flatMap((related) => CONTEXT_REQUIREMENTS.map((requirements) => ({ lineage, far, related, requirements })))),
);

/** A canvas's cards as the context reads them, and their rectangles (a fixed height: the geometry, not the card's size). */
function canvasOf(snapshot: WorkspaceSnapshot<ModuleTable>, canvasId: Uuid) {
  const items = snapshot.canvasItems.filter((i) => i.canvas_id === canvasId && i.deleted_at === null);
  const onCanvas = {
    entities: new Set(items.flatMap((i) => (i.entity_id ? [i.entity_id] : []))),
    tables: new Set(items.flatMap((i) => (i.source_table_id ? [i.source_table_id] : []))),
    requirements: new Set(items.flatMap((i) => (i.requirement_id ? [i.requirement_id] : []))),
  };
  const rect = (i: (typeof items)[number]): Rect => ({ x: i.x, y: i.y, w: i.requirement_id ? 230 : (i.width ?? CARD_W), h: i.requirement_id ? REQ_H : H });
  const frames = snapshot.frames.filter((f) => f.canvas_id === canvasId && f.deleted_at === null && !f.collapsed).map((f) => ({ x: f.x, y: f.y - 28, w: f.width, h: f.height + 28 }));
  return { items, onCanvas, rect, frames };
}

const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

function checkEverything(snapshot: WorkspaceSnapshot<ModuleTable>) {
  const { index, requirements } = catalogLineage(snapshot);
  let plans = 0;
  let placedCards = 0;
  for (const canvas of snapshot.canvases.filter((c) => c.deleted_at === null && c.live_label_id === null)) {
    const { items, onCanvas, rect, frames } = canvasOf(snapshot, canvas.id);
    for (const item of items.filter((i) => i.entity_id || i.source_table_id)) {
      const start = item.entity_id ? { kind: "entity" as const, id: item.entity_id } : { kind: "source_table" as const, id: item.source_table_id! };
      const input: ContextInput = { start, lineage: index, requirements, relationships: snapshot.model.relationships, onCanvas };
      for (const options of ALL_OPTIONS) {
        const g = contextGroups(input, options)!;
        expect(g, `${start.kind} ${start.id}`).not.toBeNull();
        const cards = [...g.sources, ...g.targets, ...g.related, ...g.requirements];
        // each card once, never the start, never one already on the canvas
        const keys = cards.map((c) => `${c.kind}:${c.id}`);
        expect(new Set(keys).size).toBe(keys.length);
        expect(keys).not.toContain(`${start.kind}:${start.id}`);
        for (const c of cards) expect(c.kind === "entity" ? onCanvas.entities.has(c.id) : c.kind === "source_table" ? onCanvas.tables.has(c.id) : onCanvas.requirements.has(c.id)).toBe(false);
        expect(g.total).toBe(cards.length);
        for (const c of [...g.sources, ...g.targets]) expect(c.distance).toBeGreaterThanOrEqual(options.far === "one" ? 1 : 1);
        if (options.far === "one") for (const c of [...g.sources, ...g.targets]) expect(c.distance).toBe(1);
        if (options.lineage === "none") expect(g.sources.length + g.targets.length).toBe(0);
        if (!options.related || start.kind === "source_table") expect(g.related).toEqual([]);
        if (options.requirements === "none") expect(g.requirements).toEqual([]);
        // the placement: no overlap with what is there (cards and frames) nor between the placed cards
        const layoutInput: ContextLayoutInput = {
          anchor: rect(item),
          sources: g.sources.map((c) => ({ key: `${c.kind}:${c.id}`, h: H, distance: c.distance! })),
          targets: g.targets.map((c) => ({ key: `${c.kind}:${c.id}`, h: H, distance: c.distance! })),
          related: g.related.map((c) => ({ key: `${c.kind}:${c.id}`, h: H })),
          requirements: g.requirements.map((c) => ({ key: `${c.kind}:${c.id}`, h: REQ_H })),
          occupied: items.map(rect),
          frames,
        };
        const layout = contextLayout(layoutInput);
        const placed = keys.map((k) => {
          const s = layout.spots.get(k)!;
          return { x: s.x, y: s.y, w: k.startsWith("requirement:") ? 230 : CARD_W, h: k.startsWith("requirement:") ? REQ_H : H };
        });
        expect(placed).toHaveLength(keys.length);
        for (const [i, p] of placed.entries()) {
          for (const o of [...layoutInput.occupied, ...frames]) expect(overlaps(p, o), `${keys[i]} over a card or frame`).toBe(false);
          for (const q of placed.slice(i + 1)) expect(overlaps(p, q)).toBe(false);
          expect(Math.abs(p.x % 8)).toBe(0);
          expect(Math.abs(p.y % 8)).toBe(0);
        }
        // sources left of the object, targets right, nearer ones nearer
        for (const c of g.sources) expect(layout.spots.get(`${c.kind}:${c.id}`)!.x + CARD_W).toBeLessThanOrEqual(item.x);
        for (const c of g.targets) expect(layout.spots.get(`${c.kind}:${c.id}`)!.x).toBeGreaterThanOrEqual(item.x + (item.width ?? CARD_W));
        plans++;
        placedCards += keys.length;
      }
    }
  }
  return { plans, placedCards };
}

// every card of every canvas with all 48 option combinations: a few seconds while the whole suite runs (a timeout of its own)
describe("the context's plan and placement on every start and every option", () => {
  it("on the demo", () => {
    const { plans, placedCards } = checkEverything(retail);
    expect(plans).toBeGreaterThan(500);
    expect(placedCards).toBeGreaterThan(100);
  }, 60_000);

  it("on the help's example", async () => {
    const { plans, placedCards } = checkEverything(await exampleSnapshot());
    expect(plans).toBeGreaterThan(1000);
    expect(placedCards).toBeGreaterThan(100);
  }, 60_000);
});

describe("the context's groups on the demo (AC-6, D-S4)", () => {
  const { index, requirements } = catalogLineage(retail);
  const entity = (name: string) => retail.model.entities.find((e) => e.name === name && e.deleted_at === null)!.id;
  const table = (name: string) => retail.model.sourceTables.find((t) => t.name === name && t.deleted_at === null)!.id;
  const nameOf = (c: { kind: string; id: Uuid }) =>
    c.kind === "entity"
      ? retail.model.entities.find((e) => e.id === c.id)!.name
      : c.kind === "source_table"
        ? retail.model.sourceTables.find((t) => t.id === c.id)!.name
        : retail.requirements.find((r) => r.id === c.id)!.key;
  const empty = { entities: new Set<Uuid>(), tables: new Set<Uuid>(), requirements: new Set<Uuid>() };
  const plan = (start: ContextInput["start"], options: Partial<ContextOptions>, onCanvas = empty): ContextGroups =>
    contextGroups({ start, lineage: index, requirements, relationships: retail.model.relationships, onCanvas }, { ...contextDefaults("logical"), ...options })!;

  it("has the defaults by kind", () => {
    expect(contextDefaults("logical")).toEqual({ lineage: "both", far: "one", related: false, requirements: "none" });
    expect(contextDefaults("dimensional").lineage).toBe("sources");
    expect(contextDefaults("table").lineage).toBe("targets");
  });

  it("a dimension's sources: one step its logical entities, the whole chain the tables too", () => {
    const one = plan({ kind: "entity", id: entity("Dim Customer") }, { lineage: "sources", far: "one" });
    // Dim Customer is fed from three logical entities (the demo's feeds)
    expect(one.sources.map(nameOf)).toEqual(["Country", "Customer", "Customer Address"]);
    const chain = plan({ kind: "entity", id: entity("Dim Customer") }, { lineage: "sources", far: "chain" });
    expect(chain.sources.filter((c) => c.distance === 1).map(nameOf)).toEqual(["Country", "Customer", "Customer Address"]);
    expect(chain.sources.filter((c) => c.distance === 2).every((c) => c.kind === "source_table")).toBe(true);
    expect(chain.sources.length).toBeGreaterThan(1);
  });

  it("a table's targets, and a logical entity's sources and targets", () => {
    expect(plan({ kind: "source_table", id: table("customers") }, { lineage: "targets" }).targets.map(nameOf)).toContain("Customer");
    const both = plan({ kind: "entity", id: entity("Customer") }, { lineage: "both" });
    expect(both.sources.every((c) => c.kind === "source_table")).toBe(true);
    expect(both.targets.map(nameOf)).toContain("Dim Customer");
  });

  it("requirements: «Linked to it» is the Requirements section's list; «through its lineage» adds the lineage's (D-S4)", () => {
    const start = { kind: "entity" as const, id: entity("Customer") };
    const linked = plan(start, { lineage: "both", requirements: "linked" });
    const own = requirements.of(start);
    expect(linked.requirements.map((c) => c.id)).toEqual([...own.direct, ...own.indirect.map((x) => x.requirement)].map((r) => r.id).sort((a, b) => requirements.requirements.findIndex((r) => r.id === a) - requirements.requirements.findIndex((r) => r.id === b)));
    const through = plan(start, { lineage: "both", far: "chain", requirements: "lineage" });
    expect(through.requirements.length).toBeGreaterThanOrEqual(linked.requirements.length);
    // REQ-210 reaches Customer only through Dim Customer's feed (slice 40's Q4)
    expect(through.requirements.map(nameOf)).toContain("REQ-210");
  });

  it("leaves out what is on the canvas, and counts it", () => {
    const start = { kind: "entity" as const, id: entity("Dim Customer") };
    const onCanvas = { ...empty, entities: new Set([entity("Customer"), entity("Country")]) };
    const g = plan(start, { lineage: "sources", far: "one" }, onCanvas);
    expect(g.sources.map(nameOf)).toEqual(["Customer Address"]);
    expect(g.total).toBe(1);
    expect(g.here).toBe(2);
  });
});
