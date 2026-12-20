import { describe, expect, it } from "vitest";
import {
  attribute,
  builtinStereotypes,
  canvasItem,
  concept,
  entity,
  ids,
  NOW,
  requirement,
  requirementLink,
  sourceColumn,
  sourceSystem,
  sourceTable,
} from "@/domain/__fixtures__/domain";
import type { SourceChange, WorkspaceModel } from "@/domain/types";
import { buildRequirementIndex } from "@/domain/model/requirement-index";
import { allGroups, buildTree, conceptTip, filterConcepts, filterRequirements, filterSystems, hasDefinition, isOpen, type TreeFilter } from "./tree-data";

// Customer (customer_id, email) on canvas 1; Sales Order on canvas 2 only; concept Sales holds Sales Order.
// CRM: crmprod.dbo.customer on canvas 1, crmprod.stage.orders nowhere.
const ordersTable = "01900000-0000-7000-8000-000000008002";
const model: WorkspaceModel = {
  concepts: [concept(), concept(ids.conceptSales)],
  entities: [entity(ids.customer), entity(ids.salesOrder, { concept_id: ids.conceptSales, stereotype: "link" })],
  attributes: [attribute(ids.customerId), attribute(ids.email)],
  relationships: [],
  sourceSystems: [sourceSystem()],
  sourceTables: [sourceTable(), sourceTable({ id: ordersTable, schema_name: "stage", name: "orders" })],
  sourceColumns: [sourceColumn(ids.colCustId), sourceColumn(ids.colEmail), sourceColumn(ids.colFirstName)],
  mappings: [],
  sourceRelationships: [],
  sourceRelationshipColumns: [],
  classifications: [],
  classificationLinks: [],
  stereotypes: [],
  namingRules: [],
  lostOriginals: [],
  attributeInputs: [],
  mappingInputs: [],
};
const items = [
  canvasItem(ids.itemCustomer),
  canvasItem(ids.itemCrmCustomer),
  canvasItem("01900000-0000-7000-8000-00000000c003", { canvas_id: ids.canvas2, entity_id: ids.salesOrder }),
];
// Customer 360 (project A) has canvas 1 only.
const tree = buildTree(model, items, ids.canvas1, [ids.canvas1]);
const all: TreeFilter = { q: "", canvasOnly: false };

describe("buildTree", () => {
  it("lists concepts with their entities, stereotypes and on-canvas state", () => {
    expect(tree.concepts.map((c) => [c.name, c.entities.map((e) => [e.name, e.stereotype, e.presence, e.cardId])])).toEqual([
      ["Customer", [["Customer", "Object", "here", ids.itemCustomer]]],
      ["Sales", [["Sales Order", "Link", "elsewhere", null]]],
    ]);
    expect(tree.concepts[0]!.entities[0]!.fields).toEqual(["customer_id", "email"]);
  });

  it("shows the workspace's name for a stereotype's code (slice 24, item 9)", () => {
    const renamed = builtinStereotypes().map((s) => (s.code === "link" ? { ...s, name: "Association" } : s));
    const t = buildTree({ ...model, stereotypes: renamed }, items, ids.canvas1, [ids.canvas1]);
    expect(t.concepts.flatMap((c) => c.entities.map((e) => [e.name, e.stereotype]))).toEqual([["Customer", "Object"], ["Sales Order", "Association"]]);
  });

  it("groups source tables by system and database.schema", () => {
    expect(tree.systems).toHaveLength(1);
    expect(tree.systems[0]!.schemas.map((s) => [s.name, s.tables.map((t) => [t.name, t.presence, t.fields.length])])).toEqual([
      ["crmprod.dbo", [["customer", "here", 3]]],
      ["crmprod.stage", [["orders", "none", 0]]],
    ]);
  });
});

describe("filtering the tree", () => {
  it("shows everything, empty concepts included, when not filtering", () => {
    const empty = { ...tree.concepts[1]!, id: "x", entities: [] };
    expect(filterConcepts([...tree.concepts, empty], all).map((g) => g.items.length)).toEqual([1, 1, 0]);
  });

  it("searches names and attribute names, and says which attribute matched", () => {
    const shown = filterConcepts(tree.concepts, { q: "EMAIL", canvasOnly: false });
    expect(shown).toHaveLength(1);
    expect(shown[0]!.items).toEqual([{ item: tree.concepts[0]!.entities[0], hint: "attribute email", hitId: ids.email }]);
    expect(filterConcepts(tree.concepts, { q: "order", canvasOnly: false })[0]!.items[0]!.hint).toBeNull();
  });

  it("searches table and column names", () => {
    const shown = filterSystems(tree.systems, { q: "first", canvasOnly: false });
    expect(shown[0]!.total).toBe(1);
    expect(shown[0]!.schemas[0]!.items[0]!.hint).toBe("column first_name");
    // the column found, by its id, so its row is selected as an attribute's (D-72's note)
    expect(shown[0]!.schemas[0]!.items[0]!.hitId).toBe(ids.colFirstName);
    // a hit on the table's name names no column
    expect(filterSystems(tree.systems, { q: "orders", canvasOnly: false })[0]!.schemas[0]!.items[0]!.hitId).toBeUndefined();
    expect(filterSystems(tree.systems, { q: "nothing like this", canvasOnly: false })).toEqual([]);
  });

  it("“Only on this canvas” keeps what has a card here", () => {
    expect(filterConcepts(tree.concepts, { q: "", canvasOnly: true }).map((g) => g.concept.name)).toEqual(["Customer"]);
    const systems = filterSystems(tree.systems, { q: "", canvasOnly: true });
    expect(systems[0]!.schemas.map((s) => s.name)).toEqual(["crmprod.dbo"]);
  });

  it("“Only what this project uses” keeps what has a card on a canvas of the project", () => {
    expect(filterConcepts(tree.concepts, { q: "", canvasOnly: false, projectOnly: true }).map((g) => g.concept.name)).toEqual(["Customer"]);
    const wider = buildTree(model, items, ids.canvas1, [ids.canvas1, ids.canvas2]);
    expect(filterConcepts(wider.concepts, { q: "", canvasOnly: false, projectOnly: true }).map((g) => g.concept.name)).toEqual(["Customer", "Sales"]);
    expect(filterSystems(tree.systems, { q: "", canvasOnly: false, projectOnly: true })[0]!.total).toBe(1);
  });

  it("lists every group of a tab for collapse all and expand all", () => {
    expect(allGroups(tree, "model")).toEqual([`model:${ids.conceptCustomer}`, `model:${ids.conceptSales}`]);
    expect(allGroups(tree, "sources")).toEqual([`src:${ids.crm}`, `src:${ids.crm}/crmprod.dbo`, `src:${ids.crm}/crmprod.stage`]);
  });

  it("opens every group while searching, without forgetting which were folded", () => {
    const shut = new Set(["model:a"]);
    expect(isOpen(shut, "model:a", "")).toBe(false);
    expect(isOpen(shut, "model:a", "cust")).toBe(true);
    expect(isOpen(shut, "model:b", "")).toBe(true);
  });
});

describe("the Requirements tab (slice 4a, PRD items 20, 22)", () => {
  const reqs = [
    requirement(ids.req101, { kind: "need", name: "Single view of the customer" }),
    requirement(ids.req102, { kind: "data", name: "Contact data" }),
    requirement(ids.req103, { kind: "dq_rule", name: "E-mail is unique per customer" }),
    requirement(ids.req104, { kind: "business_rule", name: "Order total" }),
  ];
  const links = [
    requirementLink(ids.reqLink1, { requirement_id: ids.req101, attribute_id: null, entity_id: ids.customer }),
    requirementLink(ids.reqLink2, { requirement_id: ids.req103, attribute_id: ids.email }),
    // REQ-104 reaches only the stage table, which no canvas of the project shows
    requirementLink(ids.reqLink3, { requirement_id: ids.req104, attribute_id: null, source_table_id: ordersTable }),
  ];
  const tree = buildTree(model, items, ids.canvas1, [ids.canvas1], buildRequirementIndex(reqs, links, model));
  const keys = (f: TreeFilter) => filterRequirements(tree.requirements, f).map((g) => `${g.kind}: ${g.items.map((r) => r.key).join(", ")}`);

  it("rows carry key, name, kind, coverage and whether the project uses their scope", () => {
    expect(tree.requirements.map((r) => [r.key, r.covered, r.total, r.inProject])).toEqual([
      ["REQ-101", 0, 1, true], // an entity link: one item (slice 4b-1)
      ["REQ-102", 0, 0, false],
      ["REQ-104", 0, 0, false],
      ["REQ-103", 0, 1, true],
    ]);
  });

  it("groups by kind in order, leaves out empty groups, and searches key and name", () => {
    expect(keys({ q: "", canvasOnly: false })).toEqual(["need: REQ-101", "data: REQ-102", "business_rule: REQ-104", "dq_rule: REQ-103"]);
    expect(keys({ q: "e-mail", canvasOnly: false })).toEqual(["dq_rule: REQ-103"]);
    expect(keys({ q: "req-104", canvasOnly: false })).toEqual(["business_rule: REQ-104"]);
  });

  it("“Only what this project uses” keeps the project's; “Only on this canvas” shows none (no cards until 4b) and wins", () => {
    expect(keys({ q: "", canvasOnly: false, projectOnly: true })).toEqual(["need: REQ-101", "dq_rule: REQ-103"]);
    expect(keys({ q: "", canvasOnly: true })).toEqual([]);
    expect(keys({ q: "", canvasOnly: true, projectOnly: true })).toEqual([]);
  });

  it("folds its groups by kind", () => {
    expect(allGroups(tree, "requirements")).toEqual(["req:need", "req:data", "req:business_rule", "req:dq_rule", "req:non_functional"]);
  });
});

describe("buildTree: source changes (slice 7b, item 22)", () => {
  it("counts a system's open changes and marks a retired table historical, not missing", () => {
    const open = { workspace_id: ids.ws, source_system_id: ids.crm, status: "open", deleted_at: null } as SourceChange;
    const changes = [open, { ...open }, { ...open, status: "resolved" }, { ...open, deleted_at: NOW }] as SourceChange[];
    const retired = { ...model, sourceTables: model.sourceTables.map((t) => (t.id === ordersTable ? { ...t, missing_since: NOW, retired_since: NOW } : t)) };
    const t = buildTree(retired, items, ids.canvas1, [ids.canvas1], undefined, changes);
    expect(t.systems[0]!.openChanges).toBe(2);
    const orders = t.systems[0]!.schemas[1]!.tables[0]!;
    expect([orders.retired, orders.missing]).toEqual([true, false]);
    expect(tree.systems[0]!.openChanges).toBe(0);
  });
});

describe("the search finds aliases (slice 11, item 14, F13)", () => {
  const aliased: WorkspaceModel = {
    ...model,
    entities: [entity(ids.customer, { alias: "Klient" }), model.entities[1]!],
    attributes: [attribute(ids.customerId, { alias: "Numer klienta" }), attribute(ids.email)],
  };
  const t = buildTree(aliased, items, ids.canvas1, [ids.canvas1]);
  const found = (q: string) => filterConcepts(t.concepts, { q, canvasOnly: false }).flatMap((g) => g.items.map((s) => [s.item.name, s.hint]));

  it("carries an alias only where one is set", () => {
    expect(t.concepts[0]!.entities[0]).toMatchObject({ alias: "Klient", aliases: [{ id: ids.customerId, name: "customer_id", alias: "Numer klienta" }] });
    expect(t.concepts[1]!.entities[0]).not.toHaveProperty("alias");
    expect(t.concepts[1]!.entities[0]).not.toHaveProperty("aliases");
    expect(tree.concepts[0]!.entities[0]).not.toHaveProperty("alias");
  });

  it("finds an entity by its alias, and by an attribute's alias, naming the alias in the hint", () => {
    expect(found("klient")).toEqual([["Customer", "alias Klient"]]);
    expect(found("Numer")).toEqual([["Customer", "attribute customer_id · Numer klienta"]]);
  });

  it("a match by name is unchanged, and a name or an attribute's name comes before an alias", () => {
    expect(found("Customer")).toEqual([["Customer", null]]);
    expect(found("email")).toEqual([["Customer", "attribute email"]]);
    // "customer_id" is an attribute's name: its hint names the attribute, not the alias
    expect(found("customer_")).toEqual([["Customer", "attribute customer_id"]]);
    expect(found("Kopia")).toEqual([]);
  });

  it("names the attribute found by its id, by name or by alias, even when two share a name (slice 17)", () => {
    const hit = (q: string) => filterConcepts(t.concepts, { q, canvasOnly: false }).flatMap((g) => g.items.map((s) => s.hitId ?? null));
    expect(hit("email")).toEqual([ids.email]);
    expect(hit("Numer")).toEqual([ids.customerId]);
    expect(hit("Customer")).toEqual([null]);
    expect(hit("klient")).toEqual([null]);
  });
});

describe("the level in the left panel (slice 15a, B-1, Q4)", () => {
  // Sales Order is a fact here; the Cube tab's group lists it by concept, the Model tab does not
  const dimensional = { ...model, entities: [entity(ids.customer), entity(ids.salesOrder, { concept_id: ids.conceptSales, model_level: "dimensional" })] };
  const tab = { id: "cube", name: "Cube", title: "t", creates: ["fact"], sections: [{ key: "cube:fact", title: "Facts", mark: "cube", empty: "No facts yet.", emptyCreate: "", entities: [{ id: ids.salesOrder, meta: "no grain" }] }, { key: "cube:dimension", title: "Dimensions", mark: "cube", empty: "No dimensions yet.", emptyCreate: "", entities: [] }] };
  const levels = buildTree(dimensional, items, ids.canvas1, [ids.canvas1], undefined, [], [tab]);

  it("lists logical entities only in the Model tab, and a module's tab its own by concept with their meta", () => {
    expect(levels.concepts.map((c) => [c.name, c.entities.map((e) => e.name)])).toEqual([
      ["Customer", ["Customer"]],
      ["Sales", []],
    ]);
    expect(levels.tabs.map((t) => t.sections.map((s) => [s.title, s.total, s.concepts.map((c) => [c.name, c.entities.map((e) => [e.name, e.stereotype, e.presence])])]))).toEqual([
      [
        ["Facts", 1, [["Sales", [["Sales Order", "no grain", "elsewhere"]]]]],
        ["Dimensions", 0, []],
      ],
    ]);
  });

  it("searches each tab within its own level, and folds a tab's groups and their concepts", () => {
    expect(filterConcepts(levels.concepts, { q: "sales", canvasOnly: false }).flatMap((g) => g.items)).toEqual([]);
    expect(filterConcepts(levels.tabs[0]!.sections[0]!.concepts, { q: "sales", canvasOnly: false }).flatMap((g) => g.items.map((i) => i.item.name))).toEqual(["Sales Order"]);
    expect(allGroups(levels, "cube")).toEqual(["cube:fact", `cube:fact:${ids.conceptSales}`, "cube:dimension"]);
  });

  it("has no module tab without a module", () => {
    expect(tree.tabs).toEqual([]);
  });
});

describe("a concept's definition in the Model tab (slice 43, S43-02)", () => {
  it("carries the stored definition only where it is written, in the Model tab", () => {
    const defined = buildTree({ ...model, concepts: [concept(ids.conceptCustomer, { description_html: "<p>Buyers.</p>", description_text: "Buyers." }), concept(ids.conceptSales)] }, items, ids.canvas1, [ids.canvas1]);
    expect(defined.concepts[0]).toMatchObject({ definitionHtml: "<p>Buyers.</p>", definitionText: "Buyers." });
    expect(defined.concepts[1]).not.toHaveProperty("definitionHtml");
    expect(tree.concepts[0]).not.toHaveProperty("definitionText");
  });

  it("names the concept and its definition on one line, cut at 240 with '…'; without one, a hint for editors", () => {
    const two = { name: "Customer", definitionText: "Everyone we sell to.\n\nA prospect is one too.\n- people\n- firms" };
    expect(conceptTip(two, true)).toBe("Customer: Everyone we sell to. A prospect is one too. - people - firms");
    const long = conceptTip({ name: "Customer", definitionText: "word ".repeat(100) }, false);
    expect(long).toBe(`Customer: ${"word ".repeat(47)}word…`);
    expect(long.slice("Customer: ".length)).toHaveLength(240);
    expect(conceptTip({ name: "Sales" }, true)).toBe("Sales: no definition yet. Write one from its ⋯ menu.");
    expect(conceptTip({ name: "Sales", definitionText: "  \n " }, false)).toBe("Sales: no definition yet.");
  });

  it("offers 'Edit definition…' only when the definition has words", () => {
    expect(hasDefinition({ definitionText: "Buyers." })).toBe(true);
    expect(hasDefinition({ definitionText: " \n\n " })).toBe(false);
    expect(hasDefinition({})).toBe(false);
  });
});
