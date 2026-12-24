// Slice 66 (D-T4): "Not finished yet", a listed and a not listed case per kind.

import { describe, expect, it } from "vitest";
import { attribute, entity, ids, mapping, mappingInput, sourceColumn, sourceTable } from "../__fixtures__/domain";
import type { Attribute, Entity } from "../types";
import type { CheckInput } from "./checks";
import { lookupModel } from "./requirements";
import { unfinished, UNFINISHED_TEXTS } from "./unfinished";

const D = { definition_text: "What it is." };
const DIM = "01900000-0000-7000-8000-660000000001", NEW = "01900000-0000-7000-8000-660000000002", MAP = "01900000-0000-7000-8000-660000000003", IN = "01900000-0000-7000-8000-660000000004";

/** A finished Customer: a mapped primary key and a mapped e-mail, everything defined. */
function run(over: { entities?: Entity[]; attributes?: Attribute[]; retired?: boolean } = {}, scope: Set<string> | null = null) {
  const model = {
    entities: over.entities ?? [entity(ids.customer, D)],
    attributes: over.attributes ?? [attribute(ids.customerId, D), attribute(ids.email, D)],
    relationships: [], attributeInputs: [], lostOriginals: [], concepts: [], classifications: [], classificationLinks: [], namingRules: [], sourceRelationships: [], sourceRelationshipColumns: [],
    sourceTables: [sourceTable()],
    sourceColumns: [sourceColumn(ids.colCustId), sourceColumn(ids.colEmail, { retired_since: over.retired ? "2026-12-24T10:00:00.000Z" : null })],
    mappings: [mapping(), mapping({ id: MAP, attribute_id: ids.customerId })],
    mappingInputs: [mappingInput(), mappingInput(IN, { mapping_id: MAP, source_column_id: ids.colCustId })],
  };
  const input: CheckInput = { model, lookup: lookupModel(model), scope };
  return Object.fromEntries(unfinished(input).map((k) => [k.id, k.items.map((i) => i.text()).map((l) => `${l.name} | ${l.detail}`)]));
}
const key = (over: Partial<Attribute> = {}) => attribute(ids.customerId, { ...D, ...over });

describe("not finished yet", () => {
  it("lists nothing for a finished entity", () => {
    expect(run()).toEqual({});
  });
  it("No source: neither mapped nor calculated; not a calculated one, nor one whose column left (D-S7 a)", () => {
    const extra = (over: Partial<Attribute>) => run({ attributes: [key(), attribute(NEW, { ...D, name: "note", is_primary_key: false, ...over })] });
    expect(extra({})).toEqual({ nosource: ["Customer.note | neither mapped nor calculated"] });
    expect(extra({ is_calculated: true })).toEqual({});
    expect(run({ retired: true })).toEqual({});
  });
  it("No definition: entities of both levels and logical attributes; blanks are none", () => {
    expect(run({ entities: [entity(ids.customer, { definition_text: "  " }), entity(DIM, { name: "Dim", model_level: "dimensional" })], attributes: [key({ definition_text: null }), attribute(NEW, { entity_id: DIM, name: "k" })] })).toEqual({
      nodef: ["Customer | no definition", "Customer.customer_id | no definition", "Dim | no definition"],
    });
  });
  it("No primary key: a logical entity; not a dimensional one", () => {
    const attributes = [attribute(ids.email, D), attribute(NEW, { ...D, entity_id: DIM, name: "k", is_primary_key: false })];
    expect(run({ entities: [entity(ids.customer, D), entity(DIM, { ...D, name: "Dim", model_level: "dimensional" })], attributes })).toEqual({ nopk: ["Customer | no attribute is a primary key"] });
  });
  it("Primary keys that may be empty, copies included", () => {
    const text = "Customer.customer_id | a primary key cannot be empty: turn “Can be empty” off";
    expect(run({ attributes: [key({ is_nullable: true })] })).toEqual({ pkempty: [text] });
    expect(run({ attributes: [key({ is_nullable: true, copied_from_attribute_id: ids.orderId })] })).toEqual({ pkempty: [text] });
  });
  it("gives the key's id and version to the kind's button (slice 67), and words it", () => {
    const attributes = [key({ is_nullable: true, version: 7 })];
    const model = { entities: [entity(ids.customer, D)], attributes, relationships: [], attributeInputs: [], lostOriginals: [], concepts: [], classifications: [], classificationLinks: [], namingRules: [], sourceRelationships: [], sourceRelationshipColumns: [], sourceTables: [], sourceColumns: [], mappings: [], mappingInputs: [] };
    const kinds = unfinished({ model, lookup: lookupModel(model), scope: null });
    expect(kinds.flatMap((k) => k.items.map((i) => [k.id, i.fix]))).toEqual([["nosource", undefined], ["pkempty", { id: ids.customerId, version: 7 }]]);
    expect([UNFINISHED_TEXTS.turnOff(1), UNFINISHED_TEXTS.turnOff(24)]).toEqual(["Turn off", "Turn off for all 24"]);
    expect([UNFINISHED_TEXTS.turnedOff(1), UNFINISHED_TEXTS.turnedOff(24)]).toEqual(["“Can be empty” turned off for 1 primary key", "“Can be empty” turned off for 24 primary keys"]);
  });
  it("Dictionaries with only an id: a name or a business key is content (D-S8 a)", () => {
    const dictionary = [entity(ids.customer, { ...D, stereotype: "dictionary" })];
    expect(run({ entities: dictionary, attributes: [key()] })).toEqual({ dictid: ["Customer | only customer_id: no name or description to show"] });
    expect(run({ entities: dictionary })).toEqual({});
    expect(run({ attributes: [key()] })).toEqual({});
  });
  it("Dictionaries with only an id: one attribute that is both the primary key and the business key is still only an id", () => {
    const dictionary = [entity(ids.customer, { ...D, stereotype: "dictionary" })];
    expect(run({ entities: dictionary, attributes: [key({ is_business_key: true })] })).toEqual({ dictid: ["Customer | only customer_id: no name or description to show"] });
  });
  it("Dictionaries with only an id: not a primary key with a separate business key", () => {
    const dictionary = [entity(ids.customer, { ...D, stereotype: "dictionary" })];
    expect(run({ entities: dictionary, attributes: [key(), attribute(ids.email, { ...D, name: "code", is_business_key: true })] })).toEqual({});
  });
  it("keeps to the scope and to the approved titles", () => {
    expect(run({ attributes: [] }, new Set([DIM]))).toEqual({});
    expect([UNFINISHED_TEXTS.nosource, UNFINISHED_TEXTS.nodef, UNFINISHED_TEXTS.nopk, UNFINISHED_TEXTS.pkempty, UNFINISHED_TEXTS.dictid].map((t) => t.title)).toEqual(["No source", "No definition", "No primary key", "Primary keys that may be empty", "Dictionaries with only an id"]);
  });
});
