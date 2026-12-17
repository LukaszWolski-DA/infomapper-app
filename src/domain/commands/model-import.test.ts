import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { access, archived, builtinStereotypes, canvas, concept, entity, ids, makeCtx } from "../__fixtures__/domain";
import { ldmLayout } from "../ldm/layout";
import type { Attribute, CanvasItem, Frame } from "../types";
import { importModel, importModelLabel, importModelToast, type ModelImportState } from "./model-import";

const BIKES = readFileSync("src/domain/ldm/samples/bike-rental.yaml", "utf8");
const state = (over: Partial<ModelImportState> = {}): ModelImportState => ({
  concepts: [concept(ids.conceptCustomer)],
  entities: [entity(ids.customer)],
  stereotypes: builtinStereotypes(),
  canvas: canvas(ids.canvas1, { name: "Order flow" }),
  content: { x: 100, y: 200, width: 900, height: 400 },
  ...over,
});
const input = (text = BIKES) => ({ canvasId: ids.canvas1, fileName: "bike-rental.yaml", text });

describe("importModel (slice 62, D-T8)", () => {
  const r = importModel(makeCtx(), access("modeler"), state(), input());
  if (!r.ok) throw new Error(r.error.message);
  const rows = <T,>(table: string) => r.writeSet.writes.filter((w) => w.table === table).map((w) => (w as unknown as { row: T }).row);

  it("writes everything new in one change group named after the canvas, labelling nothing", () => {
    expect(new Set(r.writeSet.events.map((e) => e.change_group_id)).size).toBe(1);
    expect(r.writeSet.events.every((e) => e.operation === "create")).toBe(true);
    expect(r.writeSet.label).toBe(importModelLabel("Order flow"));
    expect(r.writeSet.labelNothing).toBe(true);
    expect(rows("concept")).toHaveLength(4);
    expect(rows("entity")).toHaveLength(5);
    expect(rows("attribute")).toHaveLength(26);
    expect(rows("relationship")).toHaveLength(5);
    expect(rows("frame")).toHaveLength(4);
    expect(rows("canvas_item")).toHaveLength(5);
  });

  it("renames what the workspace has (L1) and says so in the toast (AC-6)", () => {
    expect(rows<{ name: string }>("concept").map((c) => c.name)).toEqual(["Customer_IMP", "Rental", "Fleet", "Station"]);
    expect(r.value).toMatchObject({ canvasName: "Order flow", renamed: 2, counts: { concepts: 4, entities: 5, attributes: 21, relationships: 5, keyCopies: 5 } });
    expect(importModelToast(r.value)).toBe("Imported 4 concepts, 5 entities, 21 attributes and 5 relationships onto Order flow, with 5 foreign key copies. 2 names got _IMP.");
  });

  it("writes the key copies as paste does (D-63): linked, a foreign key, the original's type", () => {
    const attributes = rows<Attribute>("attribute");
    const byId = new Map(attributes.map((a) => [a.id, a]));
    const copies = attributes.filter((a) => a.copied_from_attribute_id);
    expect(copies).toHaveLength(5);
    for (const c of copies) {
      const o = byId.get(c.copied_from_attribute_id!)!;
      expect(c).toMatchObject({ is_foreign_key: true, is_primary_key: false, data_type: o.data_type, type_length: o.type_length, is_pii: o.is_pii });
    }
    const rental = rows<{ id: string; name: string }>("entity").find((e) => e.name === "Rental")!;
    expect(attributes.filter((a) => a.entity_id === rental.id).sort((a, b) => a.sort_order - b.sort_order).map((a) => a.name).slice(0, 4)).toEqual(["rental_id", "customer_id", "bike_id", "station_id"]);
  });

  it("puts the frames in one row to the right of the canvas's content, each card in its concept's frame (L2)", () => {
    const frames = rows<Frame>("frame");
    expect(frames.map((f) => f.name)).toEqual(["Customer_IMP", "Rental", "Fleet", "Station"]);
    expect(frames[0]!).toMatchObject({ x: 1160, y: 240, kind: "concept" });
    for (let i = 1; i < frames.length; i++) expect(frames[i]!.x).toBe(frames[i - 1]!.x + frames[i - 1]!.width + 96);
    const items = rows<CanvasItem>("canvas_item");
    for (const item of items) {
      const f = frames.find((x) => x.id === item.frame_id)!;
      expect(item.x).toBeGreaterThanOrEqual(f.x);
      expect(item.y).toBeGreaterThanOrEqual(f.y);
    }
    expect(r.value.bounds).toMatchObject({ x: 1160, y: 210 });
  });

  it("places from (32, 40) on an empty canvas", () => {
    expect(ldmLayout({ order: ["c0"], entities: [{ key: "e0", concept: "c0", attributes: [] } as never] }, null).frames[0]!.rect).toMatchObject({ x: 32, y: 40 });
  });

  it("is refused to reviewers and readers, in an archived workspace, on a canvas gone, and for a file with errors", () => {
    for (const role of ["reviewer", "reader"] as const) expect(importModel(makeCtx(), access(role), state(), input())).toMatchObject({ ok: false, error: { code: "forbidden" } });
    expect(importModel(makeCtx(), access("owner", archived), state(), input())).toMatchObject({ ok: false, error: { code: "archived" } });
    expect(importModel(makeCtx(), access("owner"), state({ canvas: null }), input())).toMatchObject({ ok: false, error: { code: "not_found" } });
    const bad = importModel(makeCtx(), access("owner"), state(), input("infomapper: ldm/v1\nentities: []\n"));
    expect(bad).toMatchObject({ ok: false, error: { code: "invalid", message: "The file has no concepts. Every entity belongs to a concept, so the file needs at least one." } });
  });

  it("plans against the workspace inside the write: a name made meanwhile still gets _IMP (D-T7)", () => {
    const later = importModel(makeCtx(), access("owner"), state({ entities: [entity(ids.customer), entity(ids.salesOrder, { name: "Bike" })] }), input());
    expect(later.ok && later.writeSet.writes.filter((w) => w.table === "entity").map((w) => (w as { row: { name: string } }).row.name)).toContain("Bike_IMP");
  });
});
