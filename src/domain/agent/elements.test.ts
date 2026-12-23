// The agent's elements, search, neighbours and filter on a small file written by hand (slice 65, step 2). The demo's own
// answers are `tests/agent-read.test.ts`.

import { describe, expect, it } from "vitest";
import { agentModel, CORE_KINDS, type Fragment } from "./elements";
import { filterFile, pickSections } from "./narrow";
import { elementView } from "./neighbours";
import { searchElements } from "./search";

const file: Fragment = {
  infomapper: "model/v1",
  format_revision: 2,
  state: { kind: "live", changed_at: "2026-12-23T08:00:00.000Z" },
  workspace: { name: "W", id: "w" },
  dictionaries: { classifications: [{ name: "Business key", id: "k1", code: "BK", scope: "column" }, { name: "Mine", id: "k2", scope: "column" }, { name: "Mine", id: "k3", scope: "table" }] },
  concepts: [{ name: "Customer", id: "c1" }, { name: "Order", id: "c2" }, { name: "Empty", id: "c3" }],
  entities: [
    { name: "Customer", id: "e1", alias: "Client", concept: "Customer", concept_id: "c1", definition: "Someone who buys.", attributes: [{ name: "email", id: "a1", type: "string" }, { name: "domain", id: "a2", type: "string", calculated: { inputs: [{ attribute: "email", attribute_id: "a1" }] } }] },
    { name: "Order", id: "e2", concept: "Order", concept_id: "c2", attributes: [{ name: "customer_email", id: "a3", type: "string", copy_of: "Customer.email", copy_of_id: "a1" }, { name: "Zażółć", id: "a4", type: "string" }] },
  ],
  relationships: [{ id: "r1", from: "Order", from_id: "e2", to: "Customer", to_id: "e1" }],
  sources: {
    systems: [
      { name: "CRM", id: "s1", tables: [{ name: "cust", id: "t1", schema: "dbo", classifications: ["Mine"], columns: [{ name: "mail", id: "l1", classifications: ["BK", "Mine"] }] }, { name: "spare", id: "t2", columns: [{ name: "x", id: "l2" }] }] },
      { name: "ERP", id: "s2", tables: [{ name: "ord", id: "t3", columns: [{ name: "name", id: "l3" }] }] },
    ],
    relationships: [{ name: "fk", id: "f1", from: "ERP:ord", from_id: "t3", to: "CRM:dbo.cust", to_id: "t1", columns: [{ from: "name", from_id: "l3", to: "mail", to_id: "l1" }] }],
  },
  mappings: [
    { id: "m1", target: "Customer.email", target_id: "a1", inputs: [{ column: "CRM:dbo.cust.mail", column_id: "l1" }] },
    { id: "m2", target: "Order.Zażółć", target_id: "a4", inputs: [{ column: "ERP:ord.name", column_id: "l3" }] },
  ],
  requirements: [
    { key: "REQ-1", id: "q1", name: "E-mail", links: [{ attribute: "Customer.email", attribute_id: "a1" }, { entity: "Order", entity_id: "e2" }] },
    { key: "REQ-2", id: "q2", name: "Part", part_of: "REQ-1", part_of_id: "q1", links: [{ table: "ERP:ord", table_id: "t3" }] },
  ],
  projects: [
    { name: "P", id: "p1", canvases: [{ name: "Canvas", id: "v1" }], entities: [{ entity: "Customer", entity_id: "e1" }, { entity: "Order", entity_id: "e2" }], tables: [{ table: "ERP:ord", table_id: "t3" }] },
    { name: "Bare", id: "p2" },
  ],
};
const model = agentModel(file, []);
const find = (q: string, kind?: string) => searchElements(model.elements, q, { kind, kinds: CORE_KINDS });
const around = (id: string) => elementView(model, model.byId.get(id)!, []);
const ids = (rows: unknown) => ((rows ?? []) as Fragment[]).map((r) => r.id);

describe("the elements of a file", () => {
  it("names every object with its kind and the file's own path", () => {
    const path = (id: string) => [model.byId.get(id)!.kind, model.byId.get(id)!.path];
    expect(path("a1")).toEqual(["attribute", "Customer.email"]);
    expect(path("t1")).toEqual(["source_table", "CRM:dbo.cust"]);
    expect(path("l1")).toEqual(["source_column", "CRM:dbo.cust.mail"]);
    expect(path("m1")).toEqual(["mapping", "Customer.email"]);
    expect(path("r1")).toEqual(["relationship", "Order → Customer"]);
    expect(path("q1")).toEqual(["requirement", "REQ-1"]);
    expect(model.byId.size).toBe(model.elements.length);
  });
});

describe("find_elements' search", () => {
  it("by name first, by alias, by definition, by a whole path, ignoring case and accents", () => {
    expect(ids(find("customer"))[0]).toBe("c1");
    expect(find("client")).toEqual([{ kind: "entity", id: "e1", name: "Customer", path: "Customer", alias: "Client", found_in: ["alias"] }]);
    expect(find("who buys")[0]).toMatchObject({ id: "e1", found_in: ["definition"] });
    // the attribute itself, then the mapping onto it
    expect(find("customer.EMAIL")).toMatchObject([{ id: "a1", found_in: ["path"] }, { id: "m1" }]);
    expect(ids(find("zazolc", "attribute"))).toEqual(["a4"]);
    expect(ids(find("req-2"))).toEqual(["q2"]);
  });
  it("a kind narrows it; no word, or a word nothing has, finds nothing", () => {
    expect(ids(find("customer", "entity"))).toEqual(["e1"]);
    expect(find("   ")).toEqual([]);
    expect(find("customer nowhere")).toEqual([]);
  });
});

describe("get_element's neighbours", () => {
  it("an entity: relationships, mappings in, copies of its attributes, requirements on it or its attributes", () => {
    const v = around("e1");
    expect(Object.keys(v.neighbours).sort()).toEqual(["concept", "copies", "mappings_in", "relationships", "requirements"]);
    expect(ids(v.neighbours.copies)).toEqual(["a3"]);
    expect(v.neighbours.requirements).toEqual([{ requirement: "REQ-1", requirement_id: "q1", name: "E-mail", kind: undefined, status: undefined, links: [{ attribute: "Customer.email", attribute_id: "a1" }] }]);
  });
  it("an attribute: its entity, its original, the calculations that read it", () => {
    expect(around("a3").neighbours.original).toMatchObject([{ id: "a1", path: "Customer.email" }]);
    expect(around("a1").owner).toMatchObject({ kind: "entity", id: "e1" });
    expect(ids(around("a1").neighbours.used_in_calculations)).toEqual(["a2"]);
  });
  it("a column: its table, its classifications of the column scope, its mappings and keys", () => {
    const v = around("l1");
    expect(v.owner).toMatchObject({ kind: "source_table", id: "t1" });
    expect(ids(v.neighbours.classifications)).toEqual(["k1", "k2"]);
    expect(ids(v.neighbours.mappings_out)).toEqual(["m1"]);
    expect(ids(v.neighbours.source_relationships)).toEqual(["f1"]);
    expect(ids(around("t1").neighbours.classifications)).toEqual(["k3"]);
  });
  it("a system gives its tables by name only; a requirement its parts", () => {
    const v = around("s1");
    expect(v.element.data).toEqual({ name: "CRM", id: "s1" });
    expect(ids(v.neighbours.tables)).toEqual(["t1", "t2"]);
    expect(ids(around("q1").neighbours.parts)).toEqual(["q2"]);
    expect(ids(around("q2").neighbours.part_of)).toEqual(["q1"]);
  });
});

describe("get_model_export's filters", () => {
  const systems = (f: Fragment) => ((f.sources as Fragment).systems as Fragment[]).map((s) => [s.id, ...ids(s.tables)]);
  it("without a filter or a section it is the file itself", () => {
    expect(filterFile(file, {}, [])).toBe(file);
    expect(pickSections(file, undefined)).toBe(file);
    expect(pickSections(file, [])).toBe(file);
  });
  it("a source system: all its tables, the mappings that read it and what they feed", () => {
    const f = filterFile(file, { systemId: "s1" }, []);
    expect(systems(f)).toEqual([["s1", "t1", "t2"]]);
    expect([ids(f.mappings), ids(f.entities), ids(f.concepts), ids(f.relationships), ids(f.requirements)]).toEqual([["m1"], ["e1"], ["c1"], ["r1"], ["q1"]]);
    expect(f.projects).toEqual([{ name: "P", id: "p1", canvases: [{ name: "Canvas", id: "v1" }], entities: [{ entity: "Customer", entity_id: "e1" }] }]);
    expect(Object.keys(f)).toEqual(Object.keys(file));
  });
  it("a concept: its entities, the mappings onto them and only the tables these read", () => {
    const f = filterFile(file, { conceptId: "c2" }, []);
    expect(systems(f)).toEqual([["s2", "t3"]]);
    expect([ids(f.mappings), ids(f.entities), ids(f.concepts), ids(f.requirements)]).toEqual([["m2"], ["e2"], ["c2"], ["q1", "q2"]]);
  });
  it("both: only what joins them; a concept without entities keeps its own line", () => {
    expect(systems(filterFile(file, { systemId: "s1", conceptId: "c1" }, []))).toEqual([["s1", "t1"]]);
    const none = filterFile(file, { systemId: "s1", conceptId: "c2" }, []);
    expect([ids(none.mappings), ids(none.entities), systems(none), ids(none.concepts)]).toEqual([[], [], [], ["c2"]]);
    expect(ids(filterFile(file, { conceptId: "c3" }, []).concepts)).toEqual(["c3"]);
  });
  it("sections keep the head and the file's order", () => {
    expect(Object.keys(pickSections(file, ["mappings", "concepts"]))).toEqual(["infomapper", "format_revision", "state", "workspace", "concepts", "mappings"]);
  });
});
