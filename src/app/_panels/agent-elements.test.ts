// S70-03 (slice 70, step 3b): what the chat is told of a canvas, its cards and nothing else, always in one order; and step 4: what
// a link of an answer selects, and what «Show on canvas» lights.

import { describe, expect, it } from "vitest";
import type { ModuleView } from "@/ui/modules";
import { canvasElements, linkTarget, marksOf, type AgentCard } from "./agent-elements";

type Args = Parameters<typeof canvasElements>;
const rows = (...pairs: [string, string][]) => new Map(pairs.map(([id, name]) => [id, { id, name }]));
const indexes = {
  ix: { entity: rows(["e1", "Rental"], ["e2", "Bike"], ["e3", "Fact Rental"], ["e4", "Bike"]), table: rows(["t1", "BIKES"], ["t2", "A_TABLE"]) },
  rx: { byId: new Map([["r1", { id: "r1", key: "BR-2", name: "Prices" }], ["r2", { id: "r2", key: "BR-1", name: "Trips" }], ["r3", { id: "r3", key: "BR-9", name: "Elsewhere" }]]) },
} as unknown as Args[0];
const modules = { data: { infocube: { cubeEntities: [{ entity_id: "e3", role: "fact", deleted_at: null }] } } } as unknown as ModuleView;
const card = (kind: AgentCard["kind"], targetId: string): AgentCard => ({ id: `card-${targetId}`, kind, targetId });
const cards = [card("src", "t1"), card("ent", "e1"), card("ent", "e4"), card("ent", "e3"), card("src", "t2"), card("ent", "e2"), card("ent", "gone")];
const placed = (id: string) => id !== "r3";

describe("the elements of a canvas", () => {
  it("are its entities, facts and dimensions, its tables, then its requirements, by name and id", () => {
    expect(canvasElements(indexes, cards, placed, modules)).toEqual([
      { kind: "entity", id: "e2", name: "Bike" },
      { kind: "entity", id: "e4", name: "Bike" },
      { kind: "fact", id: "e3", name: "Fact Rental" },
      { kind: "entity", id: "e1", name: "Rental" },
      { kind: "source_table", id: "t2", name: "A_TABLE" },
      { kind: "source_table", id: "t1", name: "BIKES" },
      { kind: "requirement", id: "r2", name: "BR-1 Trips" },
      { kind: "requirement", id: "r1", name: "BR-2 Prices" },
    ]);
  });

  it("are the same whatever the order of the cards", () => {
    expect(canvasElements(indexes, [...cards].reverse(), placed, modules)).toEqual(canvasElements(indexes, cards, placed, modules));
  });
});

describe("the way back to the canvas (step 4)", () => {
  // customers(cust, mail) → Customer(id, email); Customer – Order; Customer.email → Dim(d_email); Order has no card here
  const by = <T extends { id: string }>(...xs: T[]) => new Map(xs.map((x) => [x.id, x]));
  const model = {
    relationships: [{ id: "rel", from_entity_id: "cus", to_entity_id: "ord" }, { id: "rel2", from_entity_id: "cus", to_entity_id: "dim" }],
    mappings: [{ id: "m1", attribute_id: "id" }, { id: "m2", attribute_id: "email" }],
    sourceSystems: [{ id: "sys" }],
    sourceRelationships: [{ id: "fk", source_table_id: "t1", to_source_table_id: "t2" }],
  };
  const input = (mapping_id: string, source_column_id: string) => ({ mapping_id, source_column_id, deleted_at: null });
  const way = {
    ix: {
      model,
      entity: by({ id: "cus" }, { id: "ord" }, { id: "dim" }),
      table: by({ id: "t1" }, { id: "t2" }),
      attribute: by({ id: "id", entity_id: "cus" }, { id: "email", entity_id: "cus" }, { id: "oid", entity_id: "ord" }, { id: "dmail", entity_id: "dim" }),
      column: by({ id: "cust", source_table_id: "t1" }, { id: "mail", source_table_id: "t1" }),
      mapping: by(...model.mappings),
      inputsOf: new Map([["m1", [input("m1", "cust")]], ["m2", [input("m2", "mail")]]]),
    },
    rx: { byId: by({ id: "r1" }, { id: "r2" }) },
  } as unknown as Args[0];
  const cube = { data: { infocube: { cubeEntities: [], cubeMappings: [{ id: "x1", attribute_id: "dmail", deleted_at: null }], cubeMappingInputs: [{ mapping_id: "x1", attribute_id: "email", sort_order: 0, deleted_at: null }] } } } as unknown as ModuleView;
  const here = [card("ent", "cus"), card("ent", "dim"), card("src", "t1")];
  const el = (kind: string, id: string) => ({ kind, id, name: id });
  const marks = (...named: [string, string][]) => marksOf(named.map(([kind, id]) => el(kind, id)), way, here, (id) => id === "r1", cube);

  it("a link selects its element, or says that it is gone", () => {
    const of = (kind: string, id: string) => linkTarget(el(kind, id), way, cube);
    expect(of("entity", "cus")).toEqual({ show: { t: "entity", id: "cus" }, panel: { t: "element", kind: "entity", id: "cus" } });
    expect(of("dimension", "dim")?.show).toEqual({ t: "entity", id: "dim" });
    expect(of("attribute", "email")?.show).toEqual({ t: "attribute", id: "email" });
    expect(of("mapping", "m1")?.panel).toEqual({ t: "map", id: "m1" });
    expect(of("dimensional_mapping", "x1")?.show).toMatchObject({ t: "ext", id: "x1" });
    expect(of("source_relationship", "fk")?.show).toEqual({ t: "table", id: "t1" });
    expect(of("source_system", "sys")).toEqual({ panel: { t: "element", kind: "source_system", id: "sys" } });
    expect(of("requirement", "r2")?.panel).toEqual({ t: "req", id: "r2" });
    for (const kind of ["entity", "fact", "source_table", "attribute", "source_column", "mapping", "dimensional_mapping", "relationship", "source_relationship", "source_system", "requirement"]) expect(of(kind, "nothing"), kind).toBeNull();
  });

  it("marks rows with their cards and only the lines between them", () => {
    const { lit, here: n } = marks(["source_column", "mail"], ["attribute", "email"], ["attribute", "dmail"]);
    expect(n).toBe(3);
    expect([...lit.entities].sort()).toEqual(["cus", "dim"]);
    expect([...lit.tables]).toEqual(["t1"]);
    expect([...lit.rows]).toEqual([["mail", "marked"], ["email", "marked"], ["dmail", "marked"]]);
    expect([[...lit.mappings], [...lit.lines!], [...lit.relationships]]).toEqual([["m2"], ["x1"], []]);
  });

  it("a card named without a row stands for all of its lines; with one, only for that row's", () => {
    expect([...marks(["source_table", "t1"], ["entity", "cus"]).lit.mappings]).toEqual(["m1", "m2"]);
    expect([...marks(["source_table", "t1"], ["entity", "cus"], ["attribute", "email"]).lit.mappings]).toEqual(["m2"]);
    expect([...marks(["entity", "cus"], ["entity", "dim"]).lit.relationships]).toEqual(["rel2"]);
  });

  it("counts what this canvas shows", () => {
    expect(marks(["entity", "cus"], ["entity", "ord"], ["attribute", "oid"], ["requirement", "r1"], ["requirement", "r2"], ["entity", "nothing"]).here).toBe(2);
    expect(marks(["relationship", "rel"], ["relationship", "rel2"], ["mapping", "m1"], ["dimensional_mapping", "x1"], ["source_relationship", "fk"]).here).toBe(3);
    expect(marks(["entity", "ord"]).here).toBe(0);
  });
});
