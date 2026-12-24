// Slice 66 (D-112): InfoMapper's five new groups, a reported and a not reported case per rule (docs/prd/slice-66-acceptance.md, 3 to 5).

import { describe, expect, it } from "vitest";
import { attribute, entity, ids, mapping, mappingInput, relationship, sourceColumn, sourceRelationship, sourceTable } from "../__fixtures__/domain";
import type { Attribute, Mapping, Relationship, SourceColumn, WorkspaceModel } from "../types";
import { infoMapperGroups, lineOf, modelChecks, type CheckInput } from "./checks";
import { lookupModel } from "./requirements";

const uid = (n: number) => `01900000-0000-7000-8000-66${String(n).padStart(10, "0")}`;
const T = "2026-12-24T10:00:00.000Z";
const [CUSTOMERS, ORDERS, SHOPS, ACCOUNTS] = [uid(1), uid(2), uid(3), uid(4)] as const;
const ORDER_CUSTOMER = uid(10); // Sales Order.customer_id, a copy of Customer.customer_id

/** Customer 1 – n Sales Order; Customer loaded from customers, the copied key from orders. */
class Model {
  entities = [entity(ids.customer), entity(ids.salesOrder)];
  attributes: Attribute[] = [
    attribute(ids.customerId),
    attribute(ids.orderId),
    attribute(ORDER_CUSTOMER, { entity_id: ids.salesOrder, name: "customer_id", data_type: "integer", type_length: null, sort_order: 1, is_primary_key: false, is_foreign_key: true, is_nullable: false, copied_from_attribute_id: ids.customerId }),
  ];
  relationships: Relationship[] = [relationship()];
  tables = [CUSTOMERS, ORDERS, SHOPS, ACCOUNTS].map((id, i) => sourceTable({ id, name: ["customers", "orders", "shops", "accounts"][i]! }));
  columns: SourceColumn[] = [];
  mappings: Mapping[] = [];
  inputs: ReturnType<typeof mappingInput>[] = [];
  keys: ReturnType<typeof sourceRelationship>[] = [];
  pairs: WorkspaceModel["sourceRelationshipColumns"] = [];
  private n = 100;
  id = () => uid(this.n++);
  column(table: string, name: string, over: Partial<SourceColumn> = {}) {
    const c = sourceColumn(this.id(), { source_table_id: table, name, data_type: "int", type_length: null, is_primary_key: false, ...over });
    this.columns.push(c);
    return c.id;
  }
  map(attributeId: string, columns: string[], over: Partial<Mapping> = {}) {
    const m = mapping({ id: this.id(), attribute_id: attributeId, ...over });
    this.mappings.push(m);
    columns.forEach((c, i) => this.inputs.push(mappingInput(this.id(), { mapping_id: m.id, source_column_id: c, sort_order: i })));
    return m.id;
  }
  foreignKey(from: string, to: string, pairs: [string, string][], over: Parameters<typeof sourceRelationship>[3] = {}) {
    const k = sourceRelationship(this.id(), from, to, over);
    this.keys.push(k);
    pairs.forEach(([a, b], i) => this.pairs.push({ ...k, id: this.id(), source_relationship_id: k.id, from_column_id: a, to_column_id: b, sort_order: i } as never));
  }
  change(id: string, over: Partial<Attribute>) {
    this.attributes = this.attributes.map((a) => (a.id === id ? { ...a, ...over } : a));
    return this;
  }
  input(scope: Set<string> | null = null): CheckInput {
    const model = {
      entities: this.entities, attributes: this.attributes, relationships: this.relationships, attributeInputs: [], lostOriginals: [], concepts: [], sourceTables: this.tables, sourceColumns: this.columns,
      mappings: this.mappings, mappingInputs: this.inputs, sourceRelationships: this.keys, sourceRelationshipColumns: this.pairs, classifications: [], classificationLinks: [], namingRules: [],
    };
    return { model, lookup: lookupModel(model), scope };
  }
  lines(id: string, scope: Set<string> | null = null) {
    return infoMapperGroups(this.input(scope)).find((g) => g.id === id)!.items.map(lineOf);
  }
  text = (id: string) => this.lines(id).map((l) => `${l.name} | ${l.detail}`);
}

describe("E1: types that do not fit", () => {
  const with_ = (data_type: string, over: Partial<Mapping> = {}, column: Partial<SourceColumn> = {}) => {
    const m = new Model();
    const id = m.map(ORDER_CUSTOMER, [m.column(ORDERS, "cust", { data_type, ...column })], over);
    return { m, id };
  };
  it("names the mapping, its status and both types, and opens the mapping", () => {
    const { m, id } = with_("varchar", {}, { type_length: 30 });
    const [line] = m.lines("types");
    expect(`${line!.name} | ${line!.detail}`).toBe("orders.cust → Sales Order.customer_id | Draft: varchar(30) into integer");
    expect([line!.go, line!.panels, line!.marks]).toEqual([{ t: "map", id }, [{ t: "map", id }, { t: "attribute", id: ORDER_CUSTOMER }], [{ t: "attribute", id: ORDER_CUSTOMER }]]);
  });
  it("gives one line per mapping, however many inputs do not fit", () => {
    const m = new Model();
    m.map(ORDER_CUSTOMER, [m.column(ORDERS, "a", { data_type: "date" }), m.column(ORDERS, "b", { data_type: "bit" })], { status: "approved" });
    expect(m.text("types")).toEqual(["orders.a + orders.b → Sales Order.customer_id | Approved: date into integer"]);
  });
  it("reports no fitting type, no transformation with a rule, no historical mapping and no retired input", () => {
    expect(with_("int").m.text("types")).toEqual([]);
    expect(with_("varchar", { kind: "transform", rule_expression: "CAST(cust AS int)" }).m.text("types")).toEqual([]);
    expect(with_("varchar", {}, { retired_since: T }).m.text("types")).toEqual([]);
    const m = new Model();
    m.map(ORDER_CUSTOMER, [m.column(ORDERS, "a"), m.column(ORDERS, "old", { data_type: "date", retired_since: T })]);
    expect(m.text("types")).toEqual([]);
  });
});

describe("E2: keys loaded from the wrong table", () => {
  /** customers.id loads Customer; orders.shop_id, a foreign key to shops, loads the copied key. */
  const wrong = () => {
    const m = new Model();
    const customerId = m.column(CUSTOMERS, "id", { is_primary_key: true }), shopId = m.column(SHOPS, "id", { is_primary_key: true }), column = m.column(ORDERS, "shop_id", { is_foreign_key: true });
    m.map(ids.customerId, [customerId]);
    m.map(ORDER_CUSTOMER, [column]);
    m.foreignKey(ORDERS, SHOPS, [[column, shopId]]);
    return { m, customerId, shopId, column };
  };
  const LINE = "Sales Order.customer_id | reads orders.shop_id, a foreign key to shops; Customer is loaded from customers";
  it("reports a copied key that reads a foreign key to another table", () => {
    const { m } = wrong();
    expect(m.text("keysrc")).toEqual([LINE]);
    expect(m.lines("keysrc")[0]!.go).toEqual({ t: "attribute", id: ORDER_CUSTOMER });
  });
  it("leaves out a key to a table that loads the entity, no declared key, one that left the source, and an entity without a mapping", () => {
    const right = wrong();
    right.m.map(ids.customerId, [right.shopId], { status: "draft" });
    expect(right.m.text("keysrc")).toEqual([]);
    const none = wrong();
    none.m.keys = [];
    expect(none.m.text("keysrc")).toEqual([]);
    const gone = wrong();
    gone.m.keys = gone.m.keys.map((k) => ({ ...k, missing_since: T }));
    expect(gone.m.text("keysrc")).toEqual([]);
    const unmapped = wrong();
    unmapped.m.mappings = unmapped.m.mappings.slice(1);
    expect(unmapped.m.text("keysrc")).toEqual([]);
  });
  it("leaves out a column of a table that loads the entity itself", () => {
    const { m } = wrong();
    m.map(ids.customerId, [m.column(ORDERS, "cust")]);
    expect(m.text("keysrc")).toEqual([]);
  });
  it("does not count a retired column as loading the entity, and ignores a retired input", () => {
    const { m, shopId, column } = wrong();
    m.map(ids.customerId, [shopId]);
    m.columns = m.columns.map((c) => (c.id === shopId ? { ...c, retired_since: T } : c));
    expect(m.text("keysrc")).toEqual([LINE]);
    m.columns = m.columns.map((c) => (c.id === column ? { ...c, retired_since: T } : c));
    expect(m.text("keysrc")).toEqual([]);
  });
  it("follows a chain of foreign keys, and stops at a circle", () => {
    const { m, customerId, shopId, column } = wrong();
    m.foreignKey(SHOPS, CUSTOMERS, [[shopId, customerId]]);
    expect(m.text("keysrc")).toEqual([]);
    const circle = wrong();
    circle.m.foreignKey(SHOPS, ORDERS, [[circle.shopId, circle.column]]);
    expect(circle.m.text("keysrc")).toEqual([LINE]);
    expect(column).not.toBe(shopId);
  });
  it("with several foreign keys on one column reports only when none leads to the entity's table", () => {
    const { m, customerId, column } = wrong();
    m.foreignKey(ORDERS, ACCOUNTS, [[column, m.column(ACCOUNTS, "id")]]);
    expect(m.text("keysrc")).toEqual([LINE.replace("to shops", "to accounts, shops")]);
    m.foreignKey(ORDERS, CUSTOMERS, [[column, customerId]]);
    expect(m.text("keysrc")).toEqual([]);
  });
  it("reads a composite foreign key by its pairs", () => {
    const m = new Model();
    const [custId, custRegion] = [m.column(CUSTOMERS, "id"), m.column(CUSTOMERS, "region")];
    const [shopId, shopOwner] = [m.column(SHOPS, "id"), m.column(SHOPS, "owner")];
    const [a, b] = [m.column(ORDERS, "shop"), m.column(ORDERS, "owner")];
    m.map(ids.customerId, [custId]);
    const id = m.map(ORDER_CUSTOMER, [a]);
    m.foreignKey(ORDERS, SHOPS, [[a, shopId], [b, shopOwner]]);
    m.foreignKey(SHOPS, CUSTOMERS, [[shopOwner, custRegion]]);
    // the first column's pair ends at shops.id; only the second leads on to customers
    expect(m.text("keysrc")).toEqual([LINE.replace("orders.shop_id", "orders.shop")]);
    m.inputs = m.inputs.map((i) => (i.mapping_id === id ? { ...i, source_column_id: b } : i));
    expect(m.text("keysrc")).toEqual([]);
  });
  it("leaves out a mapping that also reads a column which is no wrong key", () => {
    const { m, column } = wrong();
    m.mappings = m.mappings.slice(0, 1);
    m.map(ORDER_CUSTOMER, [column, m.column(ACCOUNTS, "customer_no")], { kind: "transform", rule_expression: "join accounts" });
    expect(m.text("keysrc")).toEqual([]);
  });
  it("leaves out a copy of an attribute that is no primary key", () => {
    const { m } = wrong();
    m.change(ids.customerId, { is_primary_key: false });
    expect(m.text("keysrc")).toEqual([]);
  });
  it("reports an entity's own key that reads a column which is only a foreign key, while another table loads it too", () => {
    const m = new Model();
    m.map(ids.customerId, [m.column(CUSTOMERS, "id", { is_primary_key: true })]);
    m.map(ids.customerId, [m.column(ORDERS, "cust_id", { is_foreign_key: true })]);
    expect(m.text("keysrc")).toEqual(["Customer.customer_id | reads orders.cust_id, a foreign key and not a key of orders; Customer is also loaded from customers"]);
  });
  it("leaves out an own key loaded from one table only, or by a column that is also its table's key", () => {
    const one = new Model();
    one.map(ids.customerId, [one.column(ORDERS, "cust_id", { is_foreign_key: true })]);
    expect(one.text("keysrc")).toEqual([]);
    const both = new Model();
    both.map(ids.customerId, [both.column(CUSTOMERS, "id", { is_primary_key: true })]);
    both.map(ids.customerId, [both.column(ACCOUNTS, "cust_id", { is_primary_key: true, is_foreign_key: true })]);
    expect(both.text("keysrc")).toEqual([]);
  });
});

describe("E3: rules that cannot run", () => {
  const BAD = "CASE WHEN x = 1 THEN 1 WHEN 0 THEN 0 END";
  const DETAIL = "after CASE WHEN every WHEN needs a condition; “WHEN 0” has only a value";
  it("reports a transformation's rule and a calculation's, at both levels", () => {
    const m = new Model();
    m.map(ORDER_CUSTOMER, [m.column(ORDERS, "x")], { kind: "transform", rule_expression: BAD });
    m.entities.push(entity(uid(20), { name: "Fact", model_level: "dimensional" }));
    m.attributes.push(attribute(uid(21), { entity_id: uid(20), name: "net", is_calculated: true, calc_rule: "CASE(x AS int)" }));
    m.change(ids.orderId, { is_calculated: true, calc_rule: BAD });
    expect(m.text("badrule").sort()).toEqual(["Fact.net | “CASE(… AS …)” looks like CAST(… AS …)", `Sales Order.order_id | ${DETAIL}`, `orders.x → Sales Order.customer_id | ${DETAIL}`]);
  });
  it("leaves out a good rule, and a rule no calculation uses any more", () => {
    const m = new Model();
    m.map(ORDER_CUSTOMER, [m.column(ORDERS, "x")], { kind: "transform", rule_expression: "CASE WHEN x = 1 THEN 1 ELSE 0 END" });
    m.change(ids.orderId, { is_calculated: false, calc_rule: BAD });
    expect(m.text("badrule")).toEqual([]);
  });
});

describe("E4: direct mappings that keep a rule", () => {
  it("shows the rule's first 80 characters, and is no broken rule besides", () => {
    const m = new Model();
    const c = m.column(ORDERS, "x");
    m.map(ORDER_CUSTOMER, [c], { rule_expression: "  CASE WHEN x = 1 THEN 1 WHEN 0 THEN 0 END " });
    m.map(ORDER_CUSTOMER, [c], { rule_expression: "y".repeat(100) });
    expect(m.text("dirrule")).toEqual(["orders.x → Sales Order.customer_id | direct, but it keeps the rule “CASE WHEN x = 1 THEN 1 WHEN 0 THEN 0 END”", `orders.x → Sales Order.customer_id | direct, but it keeps the rule “${"y".repeat(79)}…”`]);
    expect(m.text("badrule")).toEqual([]);
  });
  it("leaves out a transformation's rule and an empty one", () => {
    const m = new Model();
    const c = m.column(ORDERS, "x");
    m.map(ORDER_CUSTOMER, [c], { kind: "transform", rule_expression: "x + 1" });
    m.map(ORDER_CUSTOMER, [c], { rule_expression: "   " });
    expect(m.text("dirrule")).toEqual([]);
  });
});

describe("E5: optional keys against their relationship", () => {
  const MAY = "Sales Order.customer_id | may be empty, but every Sales Order has a Customer (places)";
  const MAY_NOT = "Sales Order.customer_id | may not be empty, but a Sales Order can be without a Customer (places)";
  const optional = () => new Model().change(ORDER_CUSTOMER, { is_nullable: true });
  const second = (over: Partial<Relationship>) => relationship({ id: uid(30), label: "pays", ...over });
  it("reports both ways, in the attribute's and the relationship's panels", () => {
    expect(optional().text("optkey")).toEqual([MAY]);
    const m = new Model();
    m.relationships = [relationship({ from_min: 0 })];
    expect(m.text("optkey")).toEqual([MAY_NOT]);
    expect(m.lines("optkey")[0]!.panels).toEqual([{ t: "attribute", id: ORDER_CUSTOMER }, { t: "relationship", id: ids.relPlaces }]);
  });
  it("reads the one side's minimum when the relationship is drawn the other way", () => {
    const m = optional();
    m.relationships = [relationship({ from_entity_id: ids.salesOrder, to_entity_id: ids.customer, from_min: 0, from_max: "n", to_min: 1, to_max: "1" })];
    expect(m.text("optkey")).toEqual([MAY]);
  });
  it("leaves out what agrees, a foreign key that is no copy, 1:1, many to many and a relationship to itself", () => {
    expect(new Model().text("optkey")).toEqual([]);
    const agrees = optional();
    agrees.relationships = [relationship({ from_min: 0 })];
    expect(agrees.text("optkey")).toEqual([]);
    expect(optional().change(ORDER_CUSTOMER, { copied_from_attribute_id: null }).text("optkey")).toEqual([]);
    for (const over of [{ to_max: "1" as const }, { from_max: "n" as const }, { to_entity_id: ids.customer }]) {
      const m = optional();
      m.relationships = [relationship(over)];
      expect(m.text("optkey")).toEqual([]);
    }
  });
  it("with several relationships reports only when their minimums agree", () => {
    const agree = optional();
    agree.relationships.push(second({}));
    expect(agree.text("optkey")).toEqual([MAY.replace(" (places)", "")]);
    const differ = optional();
    differ.relationships.push(second({ from_min: 0 }));
    expect(differ.text("optkey")).toEqual([]);
  });
  it("leaves out a copy whose original may be empty (D-S4 a), and an empty part of the primary key", () => {
    expect(optional().change(ids.customerId, { is_nullable: true }).text("optkey")).toEqual([]);
    expect(optional().change(ORDER_CUSTOMER, { is_primary_key: true }).text("optkey")).toEqual([]);
  });
  it("walks the chain of copies to the entity the relationship is with", () => {
    const m = optional();
    m.entities.push(entity(uid(40), { name: "Order Line" }));
    m.attributes.push(attribute(uid(41), { entity_id: uid(40), name: "customer_id", is_primary_key: false, is_foreign_key: true, is_nullable: true, copied_from_attribute_id: ORDER_CUSTOMER }));
    m.relationships = [relationship({ id: uid(42), to_entity_id: uid(40), label: "buys" })];
    expect(m.text("optkey")).toEqual(["Order Line.customer_id | may be empty, but every Order Line has a Customer (buys)"]);
  });
});

describe("the new groups together", () => {
  it("stand in the agreed order, High first, and follow the scope", () => {
    const m = new Model().change(ORDER_CUSTOMER, { is_nullable: true });
    m.map(ORDER_CUSTOMER, [m.column(ORDERS, "x", { data_type: "date" })], { rule_expression: "x" });
    m.map(ids.orderId, [m.column(ORDERS, "y")], { kind: "transform", rule_expression: "CASE(y AS int)" });
    const c = modelChecks(m.input());
    expect(c.groups.map((g) => [g.id, g.high])).toEqual([["types", true], ["badrule", true], ["optkey", false], ["dirrule", false]]);
    expect(modelChecks(m.input(new Set([ids.customer]))).count).toBe(0);
    expect(infoMapperGroups(m.input()).map((g) => g.id)).toEqual(["wrong", "keysrc", "types", "badrule", "dup", "calc", "lost", "norel", "nokey", "optkey", "dirrule", "bk", "names"]);
  });
});
