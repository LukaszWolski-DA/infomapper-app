import { describe, expect, it } from "vitest";
import { readLdm } from "./read";
import { TOLERATED_FORMS, toleratedWarning } from "./tolerated";

const HEAD = "infomapper: ldm/v1\n";
const messages = (r: { errors?: { message: string }[]; warnings?: { message: string }[] }, k: "errors" | "warnings") => (r[k] ?? []).map((p) => p.message);

describe("readLdm: the file", () => {
  it("names a syntax error's line and column", () => {
    const r = readLdm(`${HEAD}concepts:\n  - name: A\n    definition: "not closed\n`);
    expect(r.errors).toHaveLength(1);
    expect(r.errors[0]!.message).toMatch(/^The file is not readable as YAML or JSON/);
    expect(r.errors[0]!.line).toBeGreaterThanOrEqual(4);
  });

  it("refuses a key twice, in YAML and in JSON (one parser)", () => {
    expect(readLdm(`${HEAD}concepts: []\nconcepts: []\n`).errors[0]!.line).toBe(3);
    expect(readLdm('{"infomapper": "ldm/v1", "concepts": [], "concepts": []}').errors).toHaveLength(1);
  });

  it("checks the key infomapper: ldm/v1 and model/v1 only (D-S2)", () => {
    expect(readLdm("infomapper: ldm/v1\nconcepts: []\n").errors).toEqual([]);
    expect(readLdm("infomapper: model/v1\nconcepts: []\n").errors).toEqual([]);
    expect(messages(readLdm("infomapper: ldm/v2\nconcepts: []\n"), "errors")).toEqual(["The file says “infomapper: ldm/v2”; this InfoMapper reads ldm/v1 and model/v1."]);
    expect(messages(readLdm("concepts: []\n"), "errors")[0]).toMatch(/^The key `infomapper` is missing/);
    expect(messages(readLdm("- a\n- b\n"), "errors")).toEqual(["The file holds no model: it should be a map whose key `infomapper` is `ldm/v1`."]);
    expect(messages(readLdm("  \n"), "errors")).toEqual(["The file is empty."]);
  });

  it("refuses a text over 10 MB before reading it (D-S14)", () => {
    expect(messages(readLdm(`${HEAD}#${"x".repeat(10 * 1024 * 1024)}`), "errors")).toEqual(["The file is too large for one import (at most 10 MB of text)."]);
  });

  it("stops aliases from expanding without limit", () => {
    const bomb = `${HEAD}a: &a [x, x, x, x, x, x, x, x, x, x]\nb: &b [*a, *a, *a, *a, *a, *a, *a, *a, *a, *a]\nc: &c [*b, *b, *b, *b, *b, *b, *b, *b, *b, *b]\nd: [*c, *c, *c, *c, *c, *c, *c, *c, *c, *c]\n`;
    expect(readLdm(bomb).errors.length).toBe(1);
  });
});

describe("readLdm: fields", () => {
  const one = (attribute: string) => readLdm(`${HEAD}concepts: [{ name: C }]\nentities:\n  - name: E\n    concept: C\n    attributes:\n      - ${attribute}\n`);

  it("reads model/v1's types and their parameters", () => {
    expect(one("{ name: a, type: string, length: 20 }").entities[0]!.attributes[0]!.type).toEqual({ type: "string", customType: null, length: 20, precision: null, scale: null });
    expect(one("{ name: a, type: decimal, precision: 12, scale: 2 }").entities[0]!.attributes[0]!.type).toEqual({ type: "decimal", customType: null, length: null, precision: 12, scale: 2 });
    expect(one("{ name: a, type: custom, custom_type: uuid }").entities[0]!.attributes[0]!.type).toEqual({ type: "custom", customType: "uuid", length: null, precision: null, scale: null });
  });

  it("warns about an unknown or missing type and leaves it to the plan's string (L3)", () => {
    const r = one("{ name: a, type: Money }");
    expect(r.entities[0]!.attributes[0]!.type).toBeNull();
    expect(messages(r, "warnings")).toEqual(["The type “Money” is not one of string, integer, decimal, boolean, date, datetime, json, custom (E.a); it becomes string."]);
    expect(messages(one("{ name: a }"), "warnings")).toEqual(["No type (E.a); it becomes string."]);
    expect(messages(one("{ name: a, type: custom }"), "warnings")).toEqual(["E.a: the type custom needs `custom_type`; it becomes string."]);
  });

  it("refuses a scale without its precision, and parameters a type lacks, as warnings", () => {
    expect(messages(one("{ name: a, type: decimal, scale: 2 }"), "warnings")).toEqual(["E.a: the scale is larger than the precision, or has no precision; both are ignored."]);
    expect(messages(one("{ name: a, type: integer, length: 4 }"), "warnings")).toEqual(["E.a: a integer has no length; it is ignored."]);
  });

  it("requires both cardinalities, and lists every problem at once", () => {
    const r = readLdm(`${HEAD}concepts: [{ name: C }]\nrelationships:\n  - { from: A, to: B, from_cardinality: many }\n  - { from: A, to: B }\n`);
    expect(messages(r, "errors")).toEqual([
      "The relationship A → B: from_cardinality “many” is not one of 1, 0..1, 0..n, 1..n.",
      "The relationship A → B has no to_cardinality: write one of 1, 0..1, 0..n, 1..n.",
      "The relationship A → B has no from_cardinality: write one of 1, 0..1, 0..n, 1..n.",
      "The relationship A → B has no to_cardinality: write one of 1, 0..1, 0..n, 1..n.",
    ]);
    expect(r.errors.map((e) => e.line)).toEqual([4, 4, 5, 5]);
  });

  it("ignores a model/v1 file's other sections with one warning each (D-S4), and unknown keys once per path", () => {
    const r = readLdm(
      `infomapper: model/v1\nformat_revision: 1\nstate: { kind: live }\nworkspace: { name: W }\nmappings: [{}, {}]\nsources: { systems: [{}] }\ncolour: red\nconcepts:\n  - { name: A, colour: blue }\n  - { name: B, colour: green }\n`,
    );
    expect(messages(r, "errors")).toEqual([]);
    expect(messages(r, "warnings")).toEqual([
      "2 items of “mappings” are not imported: this import reads the logical model only (concepts, entities, relationships).",
      "1 item of “sources” is not imported: this import reads the logical model only (concepts, entities, relationships).",
      "“colour” is not part of ldm/v1 (once); it is ignored.",
      "“concepts[].colour” is not part of ldm/v1 (2 times); it is ignored.",
    ]);
  });

  it("keeps a definition's line breaks (CommonMark) and trims its ends", () => {
    const r = readLdm(`${HEAD}concepts:\n  - name: A\n    definition: |\n      One.\n\n      - two\n      - three\n`);
    expect(r.concepts[0]!.definition).toBe("One.\n\n- two\n- three");
  });
});

describe("readLdm: the tolerated draft forms (D-S1), each kind with one warning", () => {
  const draft = `infomapper: ldm/v1
model: Draft
concepts: [{ name: C }]
entities:
  - name: E
    concept: C
    stereotype: Object
    attributes:
      - { name: id, type: Integer, pk: yes }
      - { name: code, type: String(20), business_key: x }
      - { name: amount, type: "Decimal(12,2)", nullable: no }
relationships:
  - { from: E, to: E, role: parent, from_card: "0..1", to_card: "0..*" }
`;
  const r = readLdm(draft);

  it("reads them as model/v1's", () => {
    const [id, code, amount] = r.entities[0]!.attributes;
    expect(id).toMatchObject({ primaryKey: true, type: { type: "integer" } });
    expect(code).toMatchObject({ businessKey: true, type: { type: "string", length: 20 } });
    expect(amount).toMatchObject({ nullable: false, type: { type: "decimal", precision: 12, scale: 2 } });
    expect(r.relationships[0]).toMatchObject({ fromCardinality: "0..1", toCardinality: "0..n", role: "parent" });
  });

  it("warns once per kind with its count, never per occurrence", () => {
    expect(messages(r, "errors")).toEqual([]);
    expect(messages(r, "warnings")).toEqual([
      toleratedWarning("title", 1),
      toleratedWarning("pk", 1),
      toleratedWarning("type_brackets", 2),
      toleratedWarning("type_case", 3),
      toleratedWarning("boolean_text", 3),
      toleratedWarning("cardinality_key", 2),
      toleratedWarning("cardinality_token", 1),
      toleratedWarning("role", 1),
    ]);
  });

  it("has one table entry per kind", () => {
    expect(new Set(TOLERATED_FORMS.map((f) => f.kind)).size).toBe(TOLERATED_FORMS.length);
  });
});
