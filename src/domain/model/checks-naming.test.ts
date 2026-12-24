// Slice 63: the model checks' two new groups, «Business keys in the source, not in the model» (N2, D-S1 a, D-T8) and
// «Names that break the naming rules» (N4–N6, D-S5 a, D-T3), with their lines' buttons.

import { describe, expect, it } from "vitest";
import {
  attribute,
  builtins,
  classificationLink,
  concept,
  entity,
  ids,
  mapping,
  mappingInput,
  namingRule,
  relationship,
  sourceColumn,
  sourceTable,
} from "../__fixtures__/domain";
import type { WorkspaceModel } from "../types";
import { CHECK_TEXTS, infoMapperGroups, lineOf, modelChecks, type CheckInput, type ModuleChecks } from "./checks";
import { CORE_DATA_WAREHOUSE } from "./naming";
import { lookupModel } from "./requirements";

const uid = (n: number) => `01900000-0000-7000-8000-6${String(n).padStart(11, "0")}`;
const T = "2026-12-17T10:00:00.000Z";

type Model = Parameters<typeof lookupModel>[0] & Pick<WorkspaceModel, "concepts" | "classifications" | "classificationLinks" | "namingRules" | "lostOriginals" | "attributeInputs" | "relationships" | "sourceTables" | "sourceRelationships" | "sourceRelationshipColumns">;

/** Customer (customer_id PK, customer_number mapped from crm.customers.cust_id, BK in the source). */
function base(over: Partial<Model> = {}): Model {
  return {
    concepts: [concept(ids.conceptCustomer), concept(ids.conceptSales)],
    entities: [entity(ids.customer), entity(ids.salesOrder)],
    attributes: [
      attribute(ids.customerId),
      attribute(ids.email, { name: "customer_number", is_pii: false }),
      attribute(ids.orderId),
    ],
    relationships: [relationship()],
    attributeInputs: [],
    lostOriginals: [],
    mappings: [mapping({ attribute_id: ids.email })],
    mappingInputs: [mappingInput(ids.inEmail, { source_column_id: ids.colCustId })],
    sourceTables: [sourceTable()],
    // a type that fits its attribute (slice 66: "Types that do not fit")
    sourceColumns: [sourceColumn(ids.colCustId, { name: "cust_id", data_type: "varchar", type_length: 20 })],
    classifications: builtins(),
    classificationLinks: [classificationLink("BK", { columnId: ids.colCustId })],
    namingRules: [],
    sourceRelationships: [],
    sourceRelationshipColumns: [],
    ...over,
  };
}

const input = (m: Model, scope: Set<string> | null = null): CheckInput => ({ model: m as CheckInput["model"], lookup: lookupModel(m), scope });
const linesOf = (m: Model, id: string, scope: Set<string> | null = null) => infoMapperGroups(input(m, scope)).find((g) => g.id === id)!.items.map(lineOf);

describe("Business keys in the source, not in the model (N2)", () => {
  it("names an attribute mapped from a BK column, with «Mark as business key»", () => {
    const lines = linesOf(base(), "bk");
    expect(lines.map((l) => [l.name, l.detail])).toEqual([["Customer.customer_number", CHECK_TEXTS.bkInSource("customer.cust_id")]]);
    expect(lines[0]!.fix).toEqual({ t: "businessKey", id: ids.email, version: 1 });
    expect(lines[0]!.marks).toEqual([{ t: "attribute", id: ids.email }]);
    const all = modelChecks(input(base()));
    expect(all.groups.map((g) => g.id)).toEqual(["nokey", "bk"]);
    expect(all.high).toBe(false);
  });

  it("counts every mapping status", () => {
    for (const status of ["draft", "review", "approved"] as const) expect(linesOf(base({ mappings: [mapping({ attribute_id: ids.email, status })] }), "bk")).toHaveLength(1);
  });

  it("leaves out business keys, primary keys (N4 c), foreign keys and copies (D-S1 a)", () => {
    const with_ = (over: Parameters<typeof attribute>[1]) =>
      base({ attributes: [attribute(ids.customerId), attribute(ids.email, { name: "customer_number", is_pii: false, ...over }), attribute(ids.orderId)] });
    expect(linesOf(with_({ is_business_key: true }), "bk")).toEqual([]);
    expect(linesOf(with_({ is_primary_key: true }), "bk")).toEqual([]);
    expect(linesOf(with_({ is_foreign_key: true }), "bk")).toEqual([]);
    expect(linesOf(with_({ copied_from_attribute_id: ids.customerId }), "bk")).toEqual([]);
  });

  it("leaves out a retired input, keeps one that left the source", () => {
    expect(linesOf(base({ sourceColumns: [sourceColumn(ids.colCustId, { name: "cust_id", retired_since: T })] }), "bk")).toEqual([]);
    expect(linesOf(base({ sourceColumns: [sourceColumn(ids.colCustId, { name: "cust_id", missing_since: T })] }), "bk")).toHaveLength(1);
  });

  it("reads the built-in code: a renamed BK keeps working, a removed one gives nothing", () => {
    const renamed = builtins().map((c) => (c.code === "BK" ? { ...c, name: "Natural key" } : c));
    expect(linesOf(base({ classifications: renamed }), "bk")).toHaveLength(1);
    const removed = builtins().map((c) => (c.code === "BK" ? { ...c, deleted_at: T } : c));
    expect(linesOf(base({ classifications: removed }), "bk")).toEqual([]);
  });

  it("only the logical level, only the scope", () => {
    expect(linesOf(base({ entities: [entity(ids.customer, { model_level: "dimensional" }), entity(ids.salesOrder)] }), "bk")).toEqual([]);
    expect(linesOf(base(), "bk", new Set([ids.salesOrder]))).toEqual([]);
  });
});

describe("Names that break the naming rules (N4–N6)", () => {
  const preset = () => CORE_DATA_WAREHOUSE.map((r) => namingRule(r.kind, r.style, { pk_suffix: r.pk_suffix, bk_suffixes: r.bk_suffixes }));

  it("gives no line without rules", () => {
    expect(linesOf(base({ concepts: [concept(ids.conceptCustomer, { name: "reference data" })] }), "names")).toEqual([]);
  });

  it("judges concepts, entities, attributes and labels, each with its proposal and «Rename to …»", () => {
    const m = base({
      namingRules: preset(),
      concepts: [concept(ids.conceptCustomer, { name: "Reference data" }), concept(ids.conceptSales)],
      entities: [entity(ids.customer, { name: "customer" }), entity(ids.salesOrder)],
      attributes: [
        attribute(ids.customerId, { name: "CustomerKey" }),
        attribute(ids.email, { name: "Email" }),
        attribute(ids.orderId),
        attribute(uid(1), { entity_id: ids.customer, name: "customer_no", is_primary_key: false, is_business_key: true, sort_order: 2 }),
      ],
      relationships: [relationship({ label: "Places" })],
      classificationLinks: [],
    });
    const lines = linesOf(m, "names");
    expect(lines.map((l) => [l.name, l.detail])).toEqual([
      ["Concept Reference data", "concept name breaks Title Case; e.g. Reference Data"],
      ["customer", "entity name breaks Title Case; e.g. Customer"],
      ["customer.CustomerKey", "attribute name breaks snake_case; a primary key ends with _id; e.g. customer_id"],
      ["customer.Email", "attribute name breaks snake_case; e.g. email"],
      ["customer.customer_no", "attribute name a business key ends with _number or _code; e.g. customer_no_number"],
      ["customer – Sales Order (Places)", "relationship label name breaks lower case; e.g. places"],
    ]);
    expect(lines.map((l) => l.fix)).toEqual([
      { t: "rename", target: "concept", id: ids.conceptCustomer, version: 1, to: "Reference Data" },
      { t: "rename", target: "entity", id: ids.customer, version: 1, to: "Customer" },
      { t: "rename", target: "attribute", id: ids.customerId, version: 1, to: "customer_id" },
      { t: "rename", target: "attribute", id: ids.email, version: 1, to: "email" },
      { t: "rename", target: "attribute", id: uid(1), version: 1, to: "customer_no_number" },
      { t: "rename", target: "relationship", id: ids.relPlaces, version: 1, to: "places" },
    ]);
    // what each opens and marks: a concept its first entity in scope, no mark; a label its relationship, no mark
    expect(lines[0]!.go).toEqual({ t: "entity", id: ids.customer });
    expect(lines[0]!.marks).toEqual([]);
    expect(lines[1]!.marks).toEqual([{ t: "entity", id: ids.customer }]);
    expect(lines[2]!.marks).toEqual([{ t: "attribute", id: ids.customerId }]);
    expect(lines[5]!.go).toEqual({ t: "relationship", id: ids.relPlaces });
    expect(lines[5]!.marks).toEqual([]);
  });

  it("a part of a key of two attributes is judged by style only (D-S5 a); a line without a proposal has no button", () => {
    const m = base({
      namingRules: [namingRule("attribute", "snake", { pk_suffix: "_id", max_length: 10 })],
      attributes: [attribute(ids.customerId, { name: "obs_date" }), attribute(uid(2), { name: "district", is_primary_key: true }), attribute(ids.email, { name: "very_long_name_here" })],
    });
    const lines = linesOf(m, "names");
    expect(lines.map((l) => l.detail)).toEqual(["attribute name longer than 10 characters"]);
    expect(lines[0]!.fix).toBeUndefined();
  });

  it("judges a module's entities by the kind the module gives (D-T3); their attributes by style only", () => {
    const dim = entity(uid(3), { name: "dim customer", model_level: "dimensional", concept_id: ids.conceptCustomer });
    const m = base({
      namingRules: [namingRule("dimension", "title"), namingRule("attribute", "snake", { pk_suffix: "_id" })],
      entities: [entity(ids.customer), entity(ids.salesOrder), dim],
      attributes: [attribute(ids.customerId), attribute(uid(4), { entity_id: dim.id, name: "customer_key", is_primary_key: true })],
    });
    const cube: ModuleChecks = { topic: "InfoCube", allWell: "", groups: [], namingKindOf: (id) => (id === dim.id ? "dimension" : null) };
    const names = modelChecks(input(m), [cube]).groups.find((g) => g.id === "names")!.items.map(lineOf);
    expect(names.map((l) => [l.name, l.detail])).toEqual([["dim customer", "dimension name breaks Title Case; e.g. Dim Customer"]]);
    // without the module, a dimensional entity has no kind
    expect(modelChecks(input(m)).groups.find((g) => g.id === "names")).toBeUndefined();
  });

  it("only the scope: a concept by its entities in scope, a label by an end in scope", () => {
    const m = base({ namingRules: preset(), concepts: [concept(ids.conceptCustomer, { name: "customer" }), concept(ids.conceptSales, { name: "sales" })], relationships: [relationship({ label: "Places" })] });
    expect(linesOf(m, "names", new Set([ids.salesOrder])).map((l) => l.name)).toEqual(["Concept sales", "Customer – Sales Order (Places)"]);
  });

  it("the home's intro names the new topics", () => {
    expect(CHECK_TEXTS.intro([])).toContain("names, naming rules, business keys, copied keys, where keys are loaded from, types, rules, calculations");
  });
});
