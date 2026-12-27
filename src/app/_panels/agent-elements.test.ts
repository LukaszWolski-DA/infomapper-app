// S70-03 (slice 70, step 3b): what the chat is told of a canvas, its cards and nothing else, always in one order.

import { describe, expect, it } from "vitest";
import type { ModuleView } from "@/ui/modules";
import { canvasElements, type AgentCard } from "./agent-elements";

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
