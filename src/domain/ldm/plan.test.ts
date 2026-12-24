import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { parse, stringify } from "yaml";
import { describe, expect, it } from "vitest";
import { conceptOrder, planLdm, type LdmPlan, type LdmWorkspace } from "./plan";
import { readLdm } from "./read";
import { toleratedWarning } from "./tolerated";

const STEREOTYPES = [
  { code: "object", name: "Object" },
  { code: "link", name: "Link" },
  { code: "dictionary", name: "Dictionary" },
  { code: "context", name: "Context" },
  { code: "informative", name: "Informative" },
];
const WS: LdmWorkspace = { concepts: [], entities: [], stereotypes: STEREOTYPES };
const sample = (name: string) => readFileSync(`src/domain/ldm/samples/${name}`, "utf8");
const plan = (text: string, ws: LdmWorkspace = WS) => planLdm(readLdm(text), ws);
const messages = (p: LdmPlan, k: "errors" | "warnings") => p[k].map((x) => x.message);
const entity = (p: LdmPlan, name: string) => p.entities.find((e) => e.name === name)!;
const copies = (p: LdmPlan) => p.keyCopies.map((k) => `${p.entities.find((e) => e.key === k.many)!.name}.${k.name}${k.existing ? " (existing)" : ""}`);
const conceptNames = (p: LdmPlan, keys: string[]) => keys.map((k) => p.concepts.find((c) => c.key === k)!.name);

describe("the prototype's Bike rental sample (S62-03)", () => {
  const p = plan(sample("bike-rental.yaml"), { ...WS, concepts: ["customer"], entities: ["Station"] });

  it("plans with no error; its draft names are each one warning", () => {
    expect(messages(p, "errors")).toEqual([]);
    expect(messages(p, "warnings")).toEqual([
      toleratedWarning("title", 1),
      toleratedWarning("pk", 5),
      toleratedWarning("type_brackets", 11),
      toleratedWarning("type_case", 21),
      toleratedWarning("cardinality_key", 10),
      toleratedWarning("cardinality_token", 5),
      toleratedWarning("role", 1),
    ]);
  });

  it("counts what it imports", () => {
    expect(p.counts).toEqual({ concepts: 4, entities: 5, attributes: 21, relationships: 5, keyCopies: 5 });
  });

  it("renames the names the workspace has, case and spaces ignored (L1)", () => {
    expect(p.renames).toEqual([
      { kind: "concept", from: "Customer", to: "Customer_IMP" },
      { kind: "entity", from: "Station", to: "Station_IMP" },
    ]);
    expect(entity(p, "Station_IMP").renamedFrom).toBe("Station");
  });

  it("copies the one side's key onto the many side, five times (L4)", () => {
    expect(copies(p)).toEqual(["Rental.customer_id", "Rental.bike_id", "Bike.model_code", "Rental.station_id", "Customer.referred_by"]);
    const rental = entity(p, "Rental");
    expect(rental.attributes.map((a) => a.name)).toEqual(["rental_id", "customer_id", "bike_id", "station_id", "rental_number", "started_at", "ended_at", "duration_min", "price"]);
    const customerId = rental.attributes.find((a) => a.name === "customer_id")!;
    expect(customerId).toMatchObject({ added: true, foreignKey: true, primaryKey: false, nullable: false, type: { data_type: "integer" } });
    expect(customerId.copyOf).toBe(entity(p, "Customer").attributes[0]!.key);
    // a relationship to itself: the one end's role names the copy, nullable as that end is optional
    expect(entity(p, "Customer").attributes.find((a) => a.name === "referred_by")).toMatchObject({ added: true, nullable: true });
  });

  it("reads the defaults: the first stereotype, a key not nullable (D-S12)", () => {
    expect(entity(p, "Bike").stereotype).toBe("object");
    expect(entity(p, "Bike Model").stereotype).toBe("dictionary");
    expect(entity(p, "Customer").attributes[0]).toMatchObject({ name: "customer_id", primaryKey: true, nullable: false });
    expect(entity(p, "Customer").attributes.find((a) => a.name === "first_name")).toMatchObject({ nullable: true, personalData: true });
    expect(entity(p, "Rental").attributes.find((a) => a.name === "price")!.type).toEqual({ data_type: "decimal", custom_type: null, type_length: null, type_precision: 8, type_scale: 2 });
  });

  it("orders the concepts with related frames side by side (L2)", () => {
    expect(conceptNames(p, p.order)).toEqual(["Customer_IMP", "Rental", "Fleet", "Station"]);
  });
});

describe("the prototype's file with mistakes (S62-02)", () => {
  const p = plan(sample("with-mistakes.yaml"));

  it("lists every error at once, with its line", () => {
    expect(p.errors.map((e) => `${e.line}: ${e.message}`)).toEqual([
      "16: The relationship Order → Customer: from_cardinality “many” is not one of 1, 0..1, 0..n, 1..n.",
      "16: The relationship Order → Customer has no to_cardinality: write one of 1, 0..1, 0..n, 1..n.",
      "17: The relationship Order → Order has no from_cardinality: write one of 1, 0..1, 0..n, 1..n.",
      "17: The relationship Order → Order has no to_cardinality: write one of 1, 0..1, 0..n, 1..n.",
      "5: The entity “Invoice” belongs to “Billing”, which is not a concept in the file.",
      "16: The relationship Order → Customer names “Customer”, which is not an entity in the file.",
      "17: The relationship Order → Order relates Order to itself: give the role of its one end (for example from_role: referred_by), the copied key's name.",
    ]);
  });

  it("and the warnings with their defaults (L3)", () => {
    expect(messages(p, "warnings")).toEqual([
      "The type “Money” is not one of string, integer, decimal, boolean, date, datetime, json, custom (Order.amount); it becomes string.",
      toleratedWarning("pk", 2),
      toleratedWarning("type_case", 2),
      toleratedWarning("cardinality_key", 1),
      "The stereotype “Hub” is not in this workspace (Order); it becomes Object.",
    ]);
  });
});

describe("the example of 11 December (order, product, invoice)", () => {
  const text = sample("order-product-invoice.yaml");

  it("is the file Łukasz handed over, unchanged", () => {
    expect(createHash("sha256").update(text.replace(/\r\n/g, "\n")).digest("hex")).toBe("5e3d56b2ff74f52dc6b959ccc96d3e125d2b5c3567c442b5bff084c44942260a");
  });

  it("imports with three key copies and its draft names as warnings", () => {
    const p = plan(text);
    expect(messages(p, "errors")).toEqual([]);
    expect(p.counts).toEqual({ concepts: 3, entities: 4, attributes: 18, relationships: 3, keyCopies: 3 });
    expect(copies(p)).toEqual(["Order Line.order_id", "Order Line.product_id", "Invoice.order_id"]);
    expect(entity(p, "Order Line").stereotype).toBe("link");
    expect(entity(p, "Order").attributes.find((a) => a.name === "order_number")).toMatchObject({ businessKey: true, nullable: false, type: { data_type: "string", type_length: 20 } });
    expect(conceptNames(p, p.order)).toEqual(["Product", "Sales", "Billing"]);
    expect(messages(p, "warnings")).toEqual([
      toleratedWarning("title", 1),
      toleratedWarning("pk", 4),
      toleratedWarning("type_brackets", 9),
      toleratedWarning("type_case", 18),
      toleratedWarning("cardinality_key", 6),
      toleratedWarning("cardinality_token", 3),
    ]);
  });

  it("gives the same plan from YAML and from JSON (L7)", () => {
    const strip = (p: LdmPlan) => JSON.parse(JSON.stringify(p, (k, v) => (k === "line" || k === "column" ? undefined : v)));
    const json = JSON.stringify(parse(text), null, 2);
    expect(strip(plan(json))).toEqual(strip(plan(text)));
  });
});

describe("the plan's rules", () => {
  const file = (entities: string, relationships = "", concepts = "[{ name: C }]") => `infomapper: ldm/v1\nconcepts: ${concepts}\nentities:\n${entities}\nrelationships:\n${relationships || "  []"}\n`;

  it("a hand-written foreign key stands for the copy (D-S6)", () => {
    const p = plan(
      file(
        "  - { name: A, concept: C, attributes: [{ name: a_id, type: integer, primary_key: true }] }\n  - { name: B, concept: C, attributes: [{ name: b_id, type: integer, primary_key: true }, { name: a_id, type: string }] }",
        '  - { from: A, to: B, from_cardinality: "1", to_cardinality: 0..n }',
      ),
    );
    expect(copies(p)).toEqual(["B.a_id (existing)"]);
    expect(p.counts.keyCopies).toBe(0);
    expect(entity(p, "B").attributes.map((a) => a.name)).toEqual(["b_id", "a_id"]);
    expect(entity(p, "B").attributes[1]).toMatchObject({ foreignKey: true, type: { data_type: "integer" }, copyOf: entity(p, "A").attributes[0]!.key });
    expect(messages(p, "warnings")).toEqual(["B.a_id stands for the copied key A.a_id: it becomes its copy, and takes that one's type and personal data."]);
    expect(p.keyCopies[0]).toMatchObject({ existing: true, converted: true });
  });

  it("a primary key is never empty: one warning names every one the file says may be (slice 67)", () => {
    const p = plan(
      file(
        "  - { name: A, concept: C, attributes: [{ name: a_id, type: integer, primary_key: true, nullable: true }, { name: note, type: string, nullable: true }] }\n  - { name: B, concept: C, attributes: [{ name: b_id, type: integer, primary_key: true, nullable: true }, { name: b_no, type: integer, primary_key: true, nullable: false }] }",
      ),
    );
    expect(messages(p, "warnings")).toEqual(["A primary key can never be empty (A.a_id, B.b_id): “Can be empty” is off."]);
    expect(p.entities.flatMap((e) => e.attributes.map((a) => [a.name, a.nullable]))).toEqual([["a_id", false], ["note", true], ["b_id", false], ["b_no", false]]);
    expect(messages(p, "errors")).toEqual([]);
  });

  it("names every attribute it turns into a key copy, also when its type stays (Łukasz, step 2)", () => {
    const p = plan(
      file(
        "  - { name: A, concept: C, attributes: [{ name: a_id, type: integer, primary_key: true }] }\n  - { name: B, concept: C, attributes: [{ name: a_id, type: integer, foreign_key: true }] }",
        '  - { from: A, to: B, from_cardinality: "1", to_cardinality: 0..n }',
      ),
    );
    expect(messages(p, "warnings")).toEqual(["B.a_id stands for the copied key A.a_id: it becomes its copy."]);
  });

  it("lists an attribute's _IMP inside its entity among the renames (D-S7)", () => {
    const p = plan(file("  - { name: A, concept: C, attributes: [{ id: x1, name: code, type: string }, { id: x2, name: Code, type: string }] }"));
    expect(p.renames).toEqual([{ kind: "attribute", from: "A.Code", to: "A.Code_IMP" }]);
    expect(messages(p, "warnings")).toEqual(["A.Code is in the file twice, both with ids: the second is imported as Code_IMP."]);
  });

  it("names a second copy of the same key {entity}_{key}, after the entity's keys (D-T9)", () => {
    const p = plan(
      file(
        "  - { name: Person, concept: C, attributes: [{ name: id, type: integer, primary_key: true }] }\n  - { name: Loan, concept: C, attributes: [{ name: id, type: integer, primary_key: true }, { name: amount, type: decimal }] }",
        '  - { from: Person, to: Loan, label: borrows, from_cardinality: "1", to_cardinality: 0..n }\n  - { from: Person, to: Loan, label: guarantees, from_cardinality: 0..1, to_cardinality: 0..n }',
      ),
    );
    expect(entity(p, "Loan").attributes.map((a) => a.name)).toEqual(["id", "person_id", "person_id_2", "amount"]);
    expect(entity(p, "Loan").attributes.map((a) => a.nullable)).toEqual([false, false, true, true]);
  });

  it("copies a composite key's every part; a relationship to itself takes {role}_{key}", () => {
    const p = plan(
      file(
        "  - { name: Line, concept: C, attributes: [{ name: order_id, type: integer, primary_key: true }, { name: line_no, type: integer, primary_key: true }] }",
        "  - { from: Line, to: Line, from_cardinality: 0..1, to_cardinality: 0..n, from_role: Replaced by }",
      ),
    );
    expect(copies(p)).toEqual(["Line.replaced_by_order_id", "Line.replaced_by_line_no"]);
  });

  it("warns about many to many and a one side without a key, once each", () => {
    const p = plan(
      file("  - { name: A, concept: C, attributes: [{ name: x, type: string }] }\n  - { name: B, concept: C, attributes: [{ name: y, type: string }] }", "  - { from: A, to: B, from_cardinality: 0..n, to_cardinality: 1..n }\n  - { from: A, to: B, from_cardinality: \"1\", to_cardinality: 0..n }\n  - { from: B, to: A, from_cardinality: 0..n, to_cardinality: 0..n }"),
    );
    expect(messages(p, "warnings")).toEqual([
      "Many to many, so no key is copied (A – B, B – A): an associative entity between them would carry both keys.",
      "The one side has no primary key, so nothing is copied onto the many side (A – B: A onto B).",
    ]);
  });

  it("refuses names twice without ids, and renames them with ids (D-S7)", () => {
    expect(messages(plan(file("  - { name: A, concept: C }\n  - { name: a, concept: C }")), "errors")).toEqual(["The entity “a” is in the file twice. Give one another name (or give both an id)."]);
    const p = plan(file("  - { id: e1, name: A, concept: C, attributes: [{ name: x, type: string }] }\n  - { id: e2, name: A, concept: C, attributes: [{ name: x, type: string }] }", '  - { from_id: e1, to_id: e2, from_cardinality: "1", to_cardinality: 0..n }'));
    expect(messages(p, "errors")).toEqual([]);
    expect(p.renames).toEqual([{ kind: "entity", from: "A", to: "A_IMP" }]);
    expect(p.relationships[0]).toMatchObject({ from: p.entities[0]!.key, to: p.entities[1]!.key });
  });

  it("resolves by id first, and refuses an id twice or one that names nothing (D-S3)", () => {
    const p = plan(file("  - { id: x, name: A, concept_id: nope }\n  - { id: x, name: B, concept: C }", "", "[{ id: c, name: C }]"));
    expect(messages(p, "errors")).toEqual(["The id “x” is used twice in the file; an id names one object.", "The entity “A” names the id “nope”, which no object of the file has."]);
  });

  it("imports calculations of the same entity, and refuses a cycle or another entity's input (D-S5)", () => {
    const ok = plan(file("  - { name: A, concept: C, attributes: [{ name: x, type: integer }, { name: y, type: integer }, { name: z, type: integer, calculated: { rule: x + y, inputs: [{ attribute: A.x }, { attribute: A.y }] } }] }"));
    expect(messages(ok, "errors")).toEqual([]);
    const a = entity(ok, "A").attributes;
    expect(a[2]!.calculated).toEqual({ rule: "x + y", inputs: [a[0]!.key, a[1]!.key] });
    const cycle = plan(file("  - { name: A, concept: C, attributes: [{ name: x, type: integer, calculated: { inputs: [{ attribute: A.y }] } }, { name: y, type: integer, calculated: { inputs: [{ attribute: A.x }] } }] }"));
    expect(messages(cycle, "errors")).toEqual(["The calculation of A.x reads its own result through other attributes (a cycle).", "The calculation of A.y reads its own result through other attributes (a cycle)."]);
    const other = plan(file("  - { name: A, concept: C, attributes: [{ name: x, type: integer }] }\n  - { name: B, concept: C, attributes: [{ name: y, type: integer, calculated: { inputs: [{ attribute: A.x }] } }] }"));
    expect(messages(other, "errors")).toEqual(["The calculated B.y reads A.x, which is not an attribute of its own entity."]);
  });

  it("makes a copy in the file a copy of the new original, following its type; one outside the file plain", () => {
    const p = plan(
      file(
        "  - { name: A, concept: C, attributes: [{ id: a1, name: code, type: string, length: 8, primary_key: true, personal_data: true }] }\n  - { name: B, concept: C, attributes: [{ name: code, type: string, length: 5, copy_of: A.code, copy_of_id: a1 }, { name: z, type: integer, copy_of: Gone.z, copy_of_id: g1 }] }",
      ),
    );
    const [code, z] = entity(p, "B").attributes;
    expect(code).toMatchObject({ copyOf: entity(p, "A").attributes[0]!.key, personalData: true, type: { type_length: 8 } });
    expect(z!.copyOf).toBeNull();
    expect(messages(p, "warnings")).toEqual(["B.z is a copy of Gone.z, which is not in the file; it is imported as an attribute of its own.", "B.code is a copy of A.code: it takes that one's type and personal data."]);
  });

  it("matches a stereotype by code, by a model/v1 dictionary's name, by name; else the first", () => {
    const p = plan(
      "infomapper: model/v1\ndictionaries: { stereotypes: [{ code: hub, name: Link }] }\nconcepts: [{ name: C }]\nentities:\n  - { name: A, concept: C, stereotype: LINK }\n  - { name: B, concept: C, stereotype: hub }\n  - { name: D, concept: C, stereotype: \" satellite \" }\n  - { name: E, concept: C, stereotype: sat }\n",
      { ...WS, stereotypes: [...STEREOTYPES, { code: "sat_x", name: "Satellite" }] },
    );
    expect(p.entities.map((e) => e.stereotype)).toEqual(["link", "link", "sat_x", "object"]);
    expect(messages(p, "warnings")).toContain("The stereotype “sat” is not in this workspace (E); it becomes Object.");
    expect(messages(p, "warnings")).toContain(toleratedWarning("stereotype_name", 1));
  });

  it("needs a concept (L3)", () => {
    expect(messages(plan("infomapper: ldm/v1\nentities: []\n"), "errors")).toEqual(["The file has no concepts. Every entity belongs to a concept, so the file needs at least one."]);
  });
});

describe("conceptOrder (L2)", () => {
  const e = (key: string, concept: string) => ({ key, concept });
  it("keeps the file's order when nothing relates them", () => {
    expect(conceptOrder(["a", "b", "c"], [], [])).toEqual(["a", "b", "c"]);
  });
  it("puts related concepts side by side, also beyond seven (the greedy order)", () => {
    const concepts = Array.from({ length: 9 }, (_, i) => `c${i}`);
    const entities = concepts.map((c) => e(`e-${c}`, c));
    const rels = [
      { from: "e-c0", to: "e-c8" },
      { from: "e-c8", to: "e-c4" },
    ];
    // the prototype's greedy rule: the most related first, then always the one most related to those placed
    expect(conceptOrder(concepts, entities, rels).slice(0, 3)).toEqual(["c8", "c0", "c4"]);
    expect(conceptOrder(["a", "b", "c"], [e("1", "a"), e("2", "b"), e("3", "c")], [{ from: "1", to: "3" }])).toEqual(["a", "c", "b"]);
  });
});

describe("a large file: 500 entities, 10,000 attributes (AC-8)", () => {
  it("reads and plans it", () => {
    const concepts = Array.from({ length: 25 }, (_, i) => ({ name: `Concept ${i + 1}`, definition: `What concept ${i + 1} holds.` }));
    const entities = Array.from({ length: 500 }, (_, i) => ({
      name: `Entity ${i + 1}`,
      concept: `Concept ${(i % 25) + 1}`,
      attributes: Array.from({ length: 20 }, (_, j) => ({ name: `attribute_${j + 1}`, type: j % 2 ? "string" : "integer", ...(j === 0 ? { primary_key: true } : {}) })),
    }));
    const relationships = Array.from({ length: 499 }, (_, i) => ({ from: `Entity ${i + 1}`, to: `Entity ${i + 2}`, from_cardinality: "1", to_cardinality: "0..n" }));
    const text = stringify({ infomapper: "ldm/v1", concepts, entities, relationships }, { lineWidth: 0 });
    const p = plan(text);
    expect(messages(p, "errors")).toEqual([]);
    expect(p.counts).toEqual({ concepts: 25, entities: 500, attributes: 10_000, relationships: 499, keyCopies: 499 });
    expect(p.order).toHaveLength(25);
  }, 30_000);
});
