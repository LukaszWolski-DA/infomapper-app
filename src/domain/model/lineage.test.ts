// The lineage function (slice 40, S40-01, S40-02, S40-05; acceptance C1, C2, § 2.4, § 2.5): per kind, both directions,
// calculated chains, a dimensional level through feeds (InfoCube on) and without them (off), draft mappings, the
// requirements by their scope (C1) and Impact's requirements (§ 2.4).

import { describe, expect, it } from "vitest";
import { attribute, entity, ids, mapping, mappingInput, relationship, requirement, requirementLink, sourceColumn, sourceSystem, sourceTable, T0 } from "../__fixtures__/domain";
import type { AttributeInput } from "../types";
import { lineageIndex, type LineageTarget } from "./lineage";
import { buildRequirementIndex } from "./requirement-index";
import type { AttributeFeeds } from "./requirements";

const id = (n: number) => `01900000-0000-7000-8000-4${String(n).padStart(11, "0")}`;
const X = {
  dim: id(1),
  firstName: id(10),
  full: id(11),
  unused: id(12),
  dEmail: id(13),
  dCalc: id(14),
  web: id(20),
  webEmail: id(21),
  web2: id(22),
  mapFn: id(30),
  mapWeb: id(31),
  inFn: id(32),
  inWeb: id(33),
  feed: id(40),
  req105: id(50),
  web2System: id(60),
  emptySystem: id(61),
};

const ws = { workspace_id: ids.ws, version: 1, created_at: T0, created_by: ids.actor, updated_at: T0, updated_by: ids.actor, deleted_at: null };
const input = (n: number, attributeId: string, inputId: string, sort = 0): AttributeInput => ({ id: id(100 + n), ...ws, attribute_id: attributeId, input_attribute_id: inputId, sort_order: sort });

const model = {
  entities: [entity(ids.customer), entity(ids.salesOrder), entity(X.dim, { name: "Dim Customer", concept_id: ids.conceptCustomer, model_level: "dimensional" })],
  attributes: [
    attribute(ids.customerId),
    attribute(ids.email),
    attribute(X.firstName, { name: "first_name", sort_order: 2, is_primary_key: false }),
    attribute(X.full, { name: "full_name", sort_order: 3, is_primary_key: false, is_calculated: true, calc_rule: "first_name || email" }),
    attribute(X.unused, { name: "unused", sort_order: 4, is_primary_key: false }),
    attribute(ids.orderId),
    attribute(X.dEmail, { entity_id: X.dim, name: "email", sort_order: 0, is_primary_key: false }),
    attribute(X.dCalc, { entity_id: X.dim, name: "email_upper", sort_order: 1, is_primary_key: false, is_calculated: true, calc_rule: "upper(email)" }),
  ],
  attributeInputs: [input(1, X.full, X.firstName, 0), input(2, X.full, ids.email, 1), input(3, X.dCalc, X.dEmail)],
  // the e-mail mapping is a draft (every status counts), the web one in review
  mappings: [mapping(), mapping({ id: X.mapFn, attribute_id: X.firstName, status: "approved", approved_by: ids.someoneElse, approved_at: T0 }), mapping({ id: X.mapWeb, attribute_id: ids.email, status: "review" })],
  mappingInputs: [mappingInput(), mappingInput(X.inFn, { mapping_id: X.mapFn, source_column_id: ids.colFirstName }), mappingInput(X.inWeb, { mapping_id: X.mapWeb, source_column_id: X.webEmail })],
  // slice 42: CRM has two tables, WEB one, the third system none
  sourceSystems: [sourceSystem(), sourceSystem({ id: X.web2System, name: "WEB" }), sourceSystem({ id: X.emptySystem, name: "Empty" })],
  sourceTables: [sourceTable(), sourceTable({ id: X.web, source_system_id: X.web2System, name: "web_users" }), sourceTable({ id: X.web2, name: "unused_table" })],
  sourceColumns: [sourceColumn(ids.colCustId), sourceColumn(ids.colEmail), sourceColumn(ids.colFirstName), sourceColumn(X.webEmail, { source_table_id: X.web, name: "email" })],
  relationships: [relationship()],
};
const feeds: AttributeFeeds = { [X.dEmail]: [{ id: X.feed, approved: true, typeConflict: false, inputs: [X.full], status: "approved" }] };
const requirements = [
  requirement(ids.req101),
  requirement(ids.req102),
  requirement(ids.req103),
  requirement(ids.req104),
  requirement(X.req105, { key: "REQ-105", kind: "dq_rule" }),
];
const links = [
  // R1: the entity Customer, an entity item only (D-31: it does not bring its attributes)
  requirementLink(id(201), { requirement_id: ids.req101, attribute_id: null, entity_id: ids.customer }),
  requirementLink(id(202), { requirement_id: ids.req102, attribute_id: ids.email }),
  // R3: a dimensional attribute: its calculation's input, that input's feed and the feed's calculation come along (D-70, D-73)
  requirementLink(id(203), { requirement_id: ids.req103, attribute_id: X.dCalc }),
  requirementLink(id(204), { requirement_id: ids.req104, attribute_id: null, source_column_id: ids.colCustId }),
  requirementLink(id(205), { requirement_id: X.req105, attribute_id: null, mapping_id: X.mapFn }),
];

const on = lineageIndex(buildRequirementIndex(requirements, links, model, feeds), model);
const off = lineageIndex(buildRequirementIndex(requirements, links, model), model);
const KEYS: Record<string, string> = { [ids.req101]: "R1", [ids.req102]: "R2", [ids.req103]: "R3", [ids.req104]: "R4", [X.req105]: "R5" };
const reqs = (xs: readonly string[]) => xs.map((x) => KEYS[x]);
const t = (kind: LineageTarget["kind"], target: string): LineageTarget => ({ kind, id: target });

describe("the requirements that concern an item (C1: the scope, by Focus's rule, plus the columns that feed it)", () => {
  it("does not bring an entity link's attributes: e-mail has R2 and R3, not R1", () => {
    expect(reqs(on.requirementsOf(t("attribute", ids.email)))).toEqual(["R2", "R3"]);
  });

  it("follows a dimensional attribute's calculation and feed down to the logical inputs (D-70, D-73)", () => {
    expect(reqs(on.requirementsOf(t("attribute", X.full)))).toEqual(["R3"]);
    expect(reqs(on.requirementsOf(t("attribute", X.firstName)))).toEqual(["R3", "R5"]);
    expect(reqs(on.requirementsOf(t("entity", X.dim)))).toEqual(["R3"]);
    expect(reqs(on.requirementsOf(t("feed", X.feed)))).toEqual(["R3"]);
  });

  it("gives a column and a table the requirements of the attributes they feed, any status", () => {
    expect(reqs(on.requirementsOf(t("source_column", ids.colEmail)))).toEqual(["R2", "R3"]);
    expect(reqs(on.requirementsOf(t("source_column", X.webEmail)))).toEqual(["R2", "R3"]);
    expect(reqs(on.requirementsOf(t("source_column", ids.colCustId)))).toEqual(["R4"]);
    expect(reqs(on.requirementsOf(t("source_table", ids.crmCustomer)))).toEqual(["R2", "R3", "R4", "R5"]);
    expect(reqs(on.requirementsOf(t("source_table", X.web2)))).toEqual([]);
  });

  it("gives an entity those whose scope holds it, a relationship either entity's, a concept its entities'", () => {
    expect(reqs(on.requirementsOf(t("entity", ids.customer)))).toEqual(["R1", "R2", "R3", "R5"]);
    expect(reqs(on.requirementsOf(t("entity", ids.salesOrder)))).toEqual([]);
    expect(reqs(on.requirementsOf(t("relationship", ids.relPlaces)))).toEqual(["R1", "R2", "R3", "R5"]);
    expect(reqs(on.requirementsOf(t("concept", ids.conceptSales)))).toEqual([]);
    expect(reqs(on.requirementsOf(t("concept", ids.conceptCustomer)))).toEqual(["R1", "R2", "R3", "R5"]);
  });

  it("gives a mapping those that hold it or its attribute; a requirement none", () => {
    expect(reqs(on.requirementsOf(t("mapping", ids.mapEmail)))).toEqual(["R2", "R3"]);
    expect(reqs(on.requirementsOf(t("mapping", X.mapFn)))).toEqual(["R3", "R5"]);
    expect(on.requirementsOf(t("requirement", ids.req101))).toEqual([]);
  });

  it("without the feeds (InfoCube off) the logical attributes leave R3's scope", () => {
    expect(reqs(off.requirementsOf(t("attribute", ids.email)))).toEqual(["R2"]);
    expect(reqs(off.requirementsOf(t("entity", ids.customer)))).toEqual(["R1", "R2", "R5"]);
  });
});

describe("the lineage: every layer the item's paths touch, both ways (C2)", () => {
  it("a column: its table, down through the attribute it fills, the calculation and the feed, not the calculation's other inputs", () => {
    const l = on.lineageOf(t("source_column", ids.colEmail))!;
    expect(l.tables).toEqual([ids.crmCustomer]);
    expect(l.columns).toEqual([ids.colEmail]);
    expect(l.attributes).toEqual([ids.email, X.full]);
    expect(l.dimensional).toEqual([X.dEmail, X.dCalc]);
    expect(l.entities).toEqual([ids.customer, X.dim]);
    expect(l.mappings).toEqual([ids.mapEmail]);
    expect(l.feeds).toEqual([X.feed]);
    expect(reqs(l.requirements)).toEqual(["R2", "R3"]);
    expect([...l.self]).toEqual([`source_column:${ids.colEmail}`]);
    expect(l.touched).toBe(true);
  });

  it("a calculated attribute: up to every input's sources (draft and in review too), down to the dimensional level", () => {
    const l = on.lineageOf(t("attribute", X.full))!;
    expect(l.attributes).toEqual([ids.email, X.firstName, X.full]);
    expect(l.columns).toEqual([ids.colEmail, ids.colFirstName, X.webEmail]);
    expect(l.tables).toEqual([ids.crmCustomer, X.web]);
    expect(l.mappings).toEqual([ids.mapEmail, X.mapFn, X.mapWeb]);
    expect(l.dimensional).toEqual([X.dEmail, X.dCalc]);
    expect([...l.self]).toEqual([`attribute:${X.full}`]);
  });

  it("a dimensional attribute: up through its calculation and feed to the source", () => {
    const l = on.lineageOf(t("attribute", X.dCalc))!;
    expect(l.dimensional).toEqual([X.dEmail, X.dCalc]);
    expect(l.attributes).toEqual([ids.email, X.firstName, X.full]);
    expect(l.tables).toEqual([ids.crmCustomer, X.web]);
    expect(reqs(l.requirements)).toEqual(["R3"]);
  });

  it("without the feeds the dimensional level is no layer", () => {
    const l = off.lineageOf(t("source_column", ids.colEmail))!;
    expect(l.dimensional).toEqual([]);
    expect(l.feeds).toEqual([]);
    expect(l.entities).toEqual([ids.customer]);
  });

  it("an entity: every attribute on a path, up and down; an unconnected attribute is none", () => {
    const l = on.lineageOf(t("entity", ids.customer))!;
    expect(l.attributes).toEqual([ids.email, X.firstName, X.full]);
    expect(l.attributes).not.toContain(X.unused);
    expect(l.dimensional).toEqual([X.dEmail, X.dCalc]);
    expect([...l.self]).toEqual([`entity:${ids.customer}`]);
    expect(reqs(l.requirements)).toEqual(["R1", "R2", "R3", "R5"]);
  });

  it("an entity nothing touches: 'Nothing feeds or uses it yet.' (§ 2.5)", () => {
    const l = on.lineageOf(t("entity", ids.salesOrder))!;
    expect(l.entities).toEqual([ids.salesOrder]);
    expect(l.touched).toBe(false);
  });

  it("a table: its mapped columns only, and the item highlighted", () => {
    const l = on.lineageOf(t("source_table", ids.crmCustomer))!;
    expect(l.columns).toEqual([ids.colEmail, ids.colFirstName]);
    expect([...l.self]).toEqual([`source_table:${ids.crmCustomer}`]);
    expect(on.lineageOf(t("source_table", X.web2))!.touched).toBe(false);
  });

  it("a mapping: both ends highlighted, and what its attribute feeds", () => {
    const l = on.lineageOf(t("mapping", X.mapWeb))!;
    expect(l.tables).toEqual([X.web]);
    expect(l.columns).toEqual([X.webEmail]);
    expect(l.attributes).toEqual([ids.email, X.full]);
    expect([...l.self].sort()).toEqual([`attribute:${ids.email}`, `source_column:${X.webEmail}`].sort());
  });

  it("a feed: its inputs up to the source and its target down", () => {
    const l = on.lineageOf(t("feed", X.feed))!;
    expect(l.attributes).toEqual([ids.email, X.firstName, X.full]);
    expect(l.dimensional).toEqual([X.dEmail, X.dCalc]);
    expect([...l.self].sort()).toEqual([`attribute:${X.full}`, `attribute:${X.dEmail}`].sort());
  });

  it("a relationship: both entities' lineage, both highlighted", () => {
    const l = on.lineageOf(t("relationship", ids.relPlaces))!;
    expect(l.entities).toEqual([ids.customer, ids.salesOrder, X.dim]);
    expect([...l.self].sort()).toEqual([`entity:${ids.customer}`, `entity:${ids.salesOrder}`].sort());
  });

  it("a concept: its entities' lineage, nothing highlighted", () => {
    const l = on.lineageOf(t("concept", ids.conceptCustomer))!;
    expect(l.entities).toEqual([ids.customer, X.dim]);
    expect(l.self.size).toBe(0);
  });

  it("a requirement: what it is traced to, with the mappings around it, and itself", () => {
    const l = on.lineageOf(t("requirement", ids.req103))!;
    expect(l.dimensional).toEqual([X.dEmail, X.dCalc]);
    expect(l.attributes).toEqual([ids.email, X.firstName, X.full]);
    expect(l.tables).toEqual([ids.crmCustomer, X.web]);
    expect(reqs(l.requirements)).toEqual(["R3"]);
    expect([...l.self]).toEqual([`requirement:${ids.req103}`]);
    const r4 = on.lineageOf(t("requirement", ids.req104))!;
    expect([r4.columns, r4.tables, r4.attributes]).toEqual([[ids.colCustId], [ids.crmCustomer], []]);
  });

  it("answers null for an item the model does not have", () => {
    expect(on.lineageOf(t("attribute", id(999)))).toBeNull();
    expect(on.lineageOf(t("feed", X.feed.replace("40", "41")))).toBeNull();
    expect(off.lineageOf(t("feed", X.feed))).toBeNull();
  });
});

describe("the impact: what depends on it, downstream only", () => {
  it("a column: the attribute it fills, the calculation, the dimensional chain, and § 2.4's requirements", () => {
    const i = on.impactOf(t("source_column", ids.colEmail))!;
    expect(i.attributes).toEqual([ids.email]);
    expect(i.calculated).toEqual([X.full]);
    expect(i.dimensional).toEqual([X.dEmail, X.dCalc]);
    expect(i.entities).toEqual([ids.customer, X.dim]);
    expect(i.relationships).toEqual([]);
    // R1 has Customer as an item, whose coverage follows e-mail; R5 is on first_name, which the column does not touch
    expect(reqs(i.requirements)).toEqual(["R1", "R2", "R3"]);
  });

  it("an attribute: not itself, its own entity left out", () => {
    const i = on.impactOf(t("attribute", ids.email))!;
    expect(i.attributes).toEqual([]);
    expect(i.calculated).toEqual([X.full]);
    expect(i.entities).toEqual([X.dim]);
    expect(reqs(i.requirements)).toEqual(["R1", "R2", "R3"]);
  });

  it("an entity: its attributes' dependants and its relationships", () => {
    const i = on.impactOf(t("entity", ids.customer))!;
    expect(i.calculated).toEqual([X.full]);
    expect(i.dimensional).toEqual([X.dEmail, X.dCalc]);
    expect(i.entities).toEqual([X.dim]);
    expect(i.relationships).toEqual([ids.relPlaces]);
    expect(reqs(i.requirements)).toEqual(["R1", "R2", "R3", "R5"]);
    expect(on.impactOf(t("entity", ids.salesOrder))).toEqual({ attributes: [], calculated: [], dimensional: [], entities: [], relationships: [ids.relPlaces], requirements: [] });
  });

  it("a table, a mapping, a feed and a concept", () => {
    expect(on.impactOf(t("source_table", X.web))!.attributes).toEqual([ids.email]);
    expect(on.impactOf(t("mapping", X.mapFn))!.calculated).toEqual([X.full]);
    expect(reqs(on.impactOf(t("mapping", X.mapFn))!.requirements)).toEqual(["R1", "R3", "R5"]);
    expect(on.impactOf(t("feed", X.feed))!.dimensional).toEqual([X.dEmail, X.dCalc]);
    expect(on.impactOf(t("concept", ids.conceptSales))!.entities).toEqual([ids.salesOrder]);
  });

  it("has no Impact for a requirement or a relationship", () => {
    expect(on.impactOf(t("requirement", ids.req101))).toBeNull();
    expect(on.impactOf(t("relationship", ids.relPlaces))).toBeNull();
  });
});

describe("the systems an item's lineage reads (the System facet)", () => {
  it("a table's or a column's own, an attribute's and an entity's through their sources", () => {
    expect(on.systemsOf(t("source_column", X.webEmail))).toEqual([X.web2System]);
    expect(on.systemsOf(t("attribute", ids.email))).toEqual([ids.crm, X.web2System]);
    expect(on.systemsOf(t("attribute", X.dCalc))).toEqual([ids.crm, X.web2System]);
    expect(on.systemsOf(t("entity", ids.salesOrder))).toEqual([]);
    expect(on.systemsOf(t("concept", ids.conceptCustomer))).toEqual([]);
  });

  it("reads the same systems as the lineage's tables, for every item", () => {
    const targets: LineageTarget[] = [
      ...model.entities.map((e) => t("entity", e.id)),
      ...model.attributes.map((a) => t("attribute", a.id)),
      ...model.sourceTables.map((x) => t("source_table", x.id)),
      ...model.sourceColumns.map((c) => t("source_column", c.id)),
      ...model.mappings.map((x) => t("mapping", x.id)),
      t("feed", X.feed),
    ];
    const systemOf = new Map(model.sourceTables.map((x) => [x.id, x.source_system_id]));
    for (const target of targets) {
      const tables = on.lineageOf(target)!.tables;
      expect(on.systemsOf(target)).toEqual([...new Set(tables.map((x) => systemOf.get(x)))]);
    }
  });
});

describe("slice 41's two reverses for the lineage table (correction 1)", () => {
  it("gives the feeds that read a logical attribute, with the dimensional attribute each fills", () => {
    expect(on.feedsReading(X.full)).toEqual([{ feedId: X.feed, target: X.dEmail }]);
    expect(on.feedsReading(ids.email)).toEqual([]);
    expect(on.feedsReading(id(999))).toEqual([]);
    // without the feeds (InfoCube off) nothing reads it
    expect(off.feedsReading(X.full)).toEqual([]);
  });

  it("gives the requirements with an entity as an item, not those that reach it through an attribute", () => {
    expect(reqs(on.entityItemRequirements(ids.customer))).toEqual(["R1"]);
    expect(on.requirementsOf(t("entity", ids.customer)).length).toBeGreaterThan(1);
    expect(on.entityItemRequirements(ids.salesOrder)).toEqual([]);
    expect(on.entityItemRequirements(id(999))).toEqual([]);
  });
});

describe("slice 42: a source system is the union of its tables (S42-01)", () => {
  const union = <T>(lists: readonly (readonly T[])[]) => [...new Set(lists.flat())].sort();
  const sorted = <T>(xs: readonly T[]) => [...xs].sort();
  const tablesOf = (system: string) => model.sourceTables.filter((x) => x.source_system_id === system).map((x) => x.id);

  for (const [name, index] of [["with the feeds", on], ["without them", off]] as const) {
    it(`gives a system's lineage, impact and requirements as its tables' together (${name})`, () => {
      for (const system of [ids.crm, X.web2System]) {
        const tables = tablesOf(system);
        const own = index.lineageOf(t("source_system", system))!;
        const each = tables.map((x) => index.lineageOf(t("source_table", x))!);
        for (const layer of ["tables", "columns", "attributes", "entities", "dimensional", "mappings", "feeds"] as const) {
          expect(sorted(own[layer])).toEqual(union(each.map((l) => l[layer])));
        }
        expect(sorted(own.requirements)).toEqual(union(tables.map((x) => index.requirementsOf(t("source_table", x)))));
        expect(sorted([...own.self])).toEqual(sorted(tables.map((x) => `source_table:${x}`)));
        expect(own.touched).toBe(each.some((l) => l.touched));

        const impact = index.impactOf(t("source_system", system))!;
        const impacts = tables.map((x) => index.impactOf(t("source_table", x))!);
        for (const layer of ["attributes", "calculated", "dimensional", "entities", "relationships", "requirements"] as const) {
          expect(sorted(impact[layer])).toEqual(union(impacts.map((i) => i[layer])));
        }
        expect(index.systemsOf(t("source_system", system))).toEqual([system]);
      }
    });
  }

  it("keeps the tables' order and finds CRM's mapped columns and their attributes", () => {
    const crm = on.lineageOf(t("source_system", ids.crm))!;
    expect(crm.tables).toEqual([ids.crmCustomer, X.web2]);
    expect(crm.attributes).toContain(ids.email);
    expect(crm.attributes).toContain(X.firstName);
  });

  it("answers a system without tables with empty sets, and an unknown or deleted one with nothing", () => {
    const empty = on.lineageOf(t("source_system", X.emptySystem))!;
    expect([empty.tables, empty.columns, empty.attributes, empty.requirements]).toEqual([[], [], [], []]);
    expect(empty.touched).toBe(false);
    expect(on.impactOf(t("source_system", X.emptySystem))!.attributes).toEqual([]);
    expect(on.lineageOf(t("source_system", id(999)))).toBeNull();
    expect(on.impactOf(t("source_system", id(999)))).toBeNull();
    expect(on.systemsOf(t("source_system", id(999)))).toEqual([]);
    const gone = lineageIndex(buildRequirementIndex(requirements, links, model), { ...model, sourceSystems: [sourceSystem({ deleted_at: T0 })] });
    expect(gone.lineageOf(t("source_system", ids.crm))).toBeNull();
  });
});

describe("steps (slice 64, D-T2): one direction at a time, with distances between cards", () => {
  const names: Record<string, string> = { [ids.customer]: "Customer", [X.dim]: "Dim", [ids.crmCustomer]: "crm.customer", [X.web]: "web_users" };
  const shown = (s: ReturnType<typeof on.stepsOf>) => s && { entities: s.entities.map((x) => `${names[x.id]}@${x.distance}`), tables: s.tables.map((x) => `${names[x.id]}@${x.distance}`) };

  it("a dimension's sources: its logical entity one step up, the tables two (the calculation inside Customer is no step)", () => {
    expect(shown(on.stepsOf({ kind: "entity", id: X.dim }, "up", { oneStep: true }))).toEqual({ entities: ["Customer@1"], tables: [] });
    expect(shown(on.stepsOf({ kind: "entity", id: X.dim }, "up"))).toEqual({ entities: ["Customer@1"], tables: ["crm.customer@2", "web_users@2"] });
  });

  it("a table's targets: the entity it maps into, then the dimension it feeds through a calculation and a feed", () => {
    expect(shown(on.stepsOf({ kind: "source_table", id: ids.crmCustomer }, "down", { oneStep: true }))).toEqual({ entities: ["Customer@1"], tables: [] });
    expect(shown(on.stepsOf({ kind: "source_table", id: ids.crmCustomer }, "down"))).toEqual({ entities: ["Customer@1", "Dim@2"], tables: [] });
    // a table has nothing upstream
    expect(shown(on.stepsOf({ kind: "source_table", id: ids.crmCustomer }, "up"))).toEqual({ entities: [], tables: [] });
  });

  it("a logical entity both ways; without InfoCube's feeds nothing reaches the dimension", () => {
    expect(shown(on.stepsOf({ kind: "entity", id: ids.customer }, "up"))).toEqual({ entities: [], tables: ["crm.customer@1", "web_users@1"] });
    expect(shown(on.stepsOf({ kind: "entity", id: ids.customer }, "down"))).toEqual({ entities: ["Dim@1"], tables: [] });
    expect(shown(off.stepsOf({ kind: "entity", id: ids.customer }, "down"))).toEqual({ entities: [], tables: [] });
    expect(on.stepsOf({ kind: "entity", id: id(999) }, "up")).toBeNull();
  });

  it("reaches, up and down together, exactly the lineage's entities and tables", () => {
    for (const start of [{ kind: "entity", id: ids.customer }, { kind: "entity", id: X.dim }, { kind: "source_table", id: ids.crmCustomer }, { kind: "source_table", id: X.web }] as const) {
      const both = [on.stepsOf(start, "up")!, on.stepsOf(start, "down")!];
      const lin = on.lineageOf(start)!;
      const entities = new Set(both.flatMap((s) => s.entities.map((x) => x.id)));
      if (start.kind === "entity") entities.add(start.id);
      const tables = new Set(both.flatMap((s) => s.tables.map((x) => x.id)));
      if (start.kind === "source_table") tables.add(start.id);
      expect([...entities].sort()).toEqual([...lin.entities].sort());
      expect([...tables].sort()).toEqual([...lin.tables].sort());
    }
  });
});
