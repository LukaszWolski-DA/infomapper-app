// Slice 63: the naming rules' commands (AC-3) and «Rename to …» (AC-4, D-T2, D-S2 a).

import { describe, expect, it } from "vitest";
import { access, archived, attribute, builtinStereotypes, concept, entity, ids, makeCtx, namingRule, relationship } from "../__fixtures__/domain";
import { CORE_DATA_WAREHOUSE, SUFFIX_REFUSAL, type NamingRuleShape } from "../model/naming";
import type { NamingRule, WorkspaceModel } from "../types";
import {
  clearNamingRules,
  NAMING_CLEAR_LABEL,
  NAMING_PRESET_LABEL,
  NO_PROPOSAL,
  PROPOSAL_CHANGED,
  renameToProposal,
  setNamingRule,
  SUFFIXES_ATTRIBUTES_ONLY,
  TAKEN_ATTRIBUTE,
  TAKEN_CONCEPT,
  TAKEN_ENTITY,
  applyNamingPreset,
} from "./naming";

const modeler = access("modeler");
const uid = (n: number) => `01900000-0000-7000-8000-7${String(n).padStart(11, "0")}`;
const CUBE: NamingRuleShape[] = [
  { kind: "fact", style: "title", max_length: null, pk_suffix: null, bk_suffixes: null },
  { kind: "dimension", style: "title", max_length: null, pk_suffix: null, bk_suffixes: null },
];
const PRESET = [...CORE_DATA_WAREHOUSE, ...CUBE];

describe("a kind's rule (AC-3)", () => {
  it("makes the kind's row on its first change, one undo step", () => {
    const r = setNamingRule(makeCtx(), modeler, { rules: [] }, { kind: "attribute", expectedVersion: null, style: "snake" });
    if (!r.ok) throw new Error(r.error.message);
    expect(r.value.rule).toMatchObject({ kind: "attribute", style: "snake", max_length: null, pk_suffix: null, bk_suffixes: null, workspace_id: ids.ws, version: 1 });
    expect(r.writeSet.writes.map((w) => `${w.kind}:${w.table}`)).toEqual(["insert:naming_rule"]);
    expect(r.writeSet.label).toBe("Change the naming rule for attributes");
  });

  it("changes the row it has, with its version", () => {
    const row = namingRule("attribute", "snake");
    const r = setNamingRule(makeCtx(), modeler, { rules: [row] }, { kind: "attribute", expectedVersion: 1, pkSuffix: " _id ", bkSuffixes: "_number,_code,_NUMBER", maxLength: 40 });
    if (!r.ok) throw new Error(r.error.message);
    expect(r.value.rule).toMatchObject({ id: row.id, version: 2, pk_suffix: "_id", bk_suffixes: "_number, _code", max_length: 40 });
    expect(r.writeSet.writes.map((w) => `${w.kind}:${w.table}`)).toEqual(["update:naming_rule"]);
  });

  it("refuses a stale version, either way: a row made meanwhile, or a newer one", () => {
    const row = namingRule("entity", "title");
    expect(setNamingRule(makeCtx(), modeler, { rules: [row] }, { kind: "entity", expectedVersion: null, style: "pascal" })).toMatchObject({ ok: false, error: { code: "stale_version" } });
    expect(setNamingRule(makeCtx(), modeler, { rules: [{ ...row, version: 2 }] }, { kind: "entity", expectedVersion: 1, style: "pascal" })).toMatchObject({ ok: false, error: { code: "stale_version" } });
    // a deleted row (cleared) is no row
    expect(setNamingRule(makeCtx(), modeler, { rules: [{ ...row, deleted_at: "2026-12-17T00:00:00.000Z" }] }, { kind: "entity", expectedVersion: null, style: "pascal" }).ok).toBe(true);
  });

  it("refuses suffixes on another kind, a bad suffix, a length out of range, and nothing to change", () => {
    expect(setNamingRule(makeCtx(), modeler, { rules: [] }, { kind: "entity", expectedVersion: null, pkSuffix: "_id" })).toMatchObject({ ok: false, error: { message: SUFFIXES_ATTRIBUTES_ONLY } });
    expect(setNamingRule(makeCtx(), modeler, { rules: [] }, { kind: "attribute", expectedVersion: null, pkSuffix: "_i d" })).toMatchObject({ ok: false, error: { message: SUFFIX_REFUSAL } });
    expect(setNamingRule(makeCtx(), modeler, { rules: [] }, { kind: "attribute", expectedVersion: null, maxLength: 201 })).toMatchObject({ ok: false, error: { code: "invalid" } });
    expect(setNamingRule(makeCtx(), modeler, { rules: [] }, { kind: "attribute", expectedVersion: null, style: "any" })).toMatchObject({ ok: false, error: { message: "Nothing to change." } });
  });

  it("is for owners, admins and modelers, never in an archived workspace", () => {
    const set = (a: ReturnType<typeof access>) => setNamingRule(makeCtx(), a, { rules: [] }, { kind: "concept", expectedVersion: null, style: "title" });
    expect(set(access("admin")).ok).toBe(true);
    expect(set(access("owner")).ok).toBe(true);
    expect(set(access("reviewer"))).toMatchObject({ ok: false, error: { code: "forbidden" } });
    expect(set(access("reader"))).toMatchObject({ ok: false, error: { code: "forbidden" } });
    expect(set(access("modeler", archived))).toMatchObject({ ok: false, error: { code: "archived" } });
  });
});

describe("the preset and clearing (N7)", () => {
  it("writes every kind of the preset in one step, InfoCube's too (D-S7 a)", () => {
    const r = applyNamingPreset(makeCtx(), modeler, { rules: [namingRule("entity", "pascal", { max_length: 30 })] }, {}, PRESET);
    if (!r.ok) throw new Error(r.error.message);
    expect(r.writeSet.label).toBe(NAMING_PRESET_LABEL);
    expect(r.writeSet.writes.map((w) => `${w.kind}:${w.table}`)).toEqual(["insert:naming_rule", "update:naming_rule", "insert:naming_rule", "insert:naming_rule", "insert:naming_rule", "insert:naming_rule"]);
    const rows = r.value.rules;
    expect(rows.map((x) => [x.kind, x.style, x.max_length, x.pk_suffix, x.bk_suffixes])).toEqual([
      ["concept", "title", null, null, null],
      ["entity", "title", null, null, null],
      ["attribute", "snake", null, "_id", "_number, _code"],
      ["relationship", "lower", null, null, null],
      ["fact", "title", null, null, null],
      ["dimension", "title", null, null, null],
    ]);
    // the same again: nothing to change
    expect(applyNamingPreset(makeCtx(), modeler, { rules: rows }, {}, PRESET)).toMatchObject({ ok: false, error: { message: "Nothing to change." } });
    expect(applyNamingPreset(makeCtx(), access("reader"), { rules: [] }, {}, PRESET)).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });

  it("clears every live rule in one step", () => {
    const rules: NamingRule[] = [namingRule("concept", "title"), namingRule("attribute", "snake"), namingRule("entity", "title", { deleted_at: "2026-12-17T00:00:00.000Z" })];
    const r = clearNamingRules(makeCtx(), modeler, { rules }, {});
    if (!r.ok) throw new Error(r.error.message);
    expect(r.value.cleared).toBe(2);
    expect(r.writeSet.label).toBe(NAMING_CLEAR_LABEL);
    expect(r.writeSet.writes.every((w) => w.kind === "update" && (w.row as NamingRule).deleted_at !== null)).toBe(true);
    expect(clearNamingRules(makeCtx(), modeler, { rules: [] }, {})).toMatchObject({ ok: false, error: { message: "Nothing to change." } });
  });
});

describe("«Rename to …» (AC-4, D-T2)", () => {
  const rules = () => CORE_DATA_WAREHOUSE.map((r) => namingRule(r.kind, r.style, { pk_suffix: r.pk_suffix, bk_suffixes: r.bk_suffixes }));
  const model = (over: Partial<WorkspaceModel> = {}): WorkspaceModel => ({
    concepts: [concept(ids.conceptCustomer, { name: "reference data" }), concept(ids.conceptSales, { name: "Reference Data X" })],
    entities: [entity(ids.customer, { name: "customer" }), entity(ids.salesOrder)],
    attributes: [attribute(ids.customerId, { name: "CustomerKey" }), attribute(ids.email, { name: "Email" }), attribute(ids.orderId)],
    relationships: [relationship({ label: "Places" })],
    sourceSystems: [],
    sourceTables: [],
    sourceColumns: [],
    mappings: [],
    mappingInputs: [],
    attributeInputs: [],
    sourceRelationships: [],
    sourceRelationshipColumns: [],
    classifications: [],
    classificationLinks: [],
    stereotypes: builtinStereotypes(),
    namingRules: rules(),
    lostOriginals: [],
    ...over,
  });
  const rename = (m: WorkspaceModel, target: "concept" | "entity" | "attribute" | "relationship", id: string, to: string, expectedVersion = 1) =>
    renameToProposal(makeCtx(), modeler, { model: m }, { target, id, expectedVersion, to });

  it("renames each kind through its own command, one undo step «Rename {old} to {new}»", () => {
    for (const [target, id, to, table, from] of [
      ["concept", ids.conceptCustomer, "Reference Data", "concept", "reference data"],
      ["entity", ids.customer, "Customer", "entity", "customer"],
      ["attribute", ids.customerId, "customer_id", "attribute", "CustomerKey"],
      ["relationship", ids.relPlaces, "places", "relationship", "Places"],
    ] as const) {
      const r = rename(model(), target, id, to);
      if (!r.ok) throw new Error(`${target}: ${r.error.message}`);
      expect(r.value).toEqual({ target, id, from, to, version: 2 });
      expect(r.writeSet.writes.map((w) => `${w.kind}:${w.table}`)).toEqual([`update:${table}`]);
      expect(r.writeSet.label).toBe(`Rename ${from} to ${to}`);
    }
  });

  it("refuses a taken name (D-S2 a): entities within their level, attributes within their entity, concepts in the workspace", () => {
    const takenEntity = model({ entities: [entity(ids.customer, { name: "customer" }), entity(ids.salesOrder, { name: "CUSTOMER" })] });
    expect(rename(takenEntity, "entity", ids.customer, "Customer")).toMatchObject({ ok: false, error: { code: "conflict", message: TAKEN_ENTITY("Customer", "customer") } });
    // a fact may share a logical entity's name
    const otherLevel = model({ entities: [entity(ids.customer, { name: "customer" }), entity(ids.salesOrder, { name: "Customer", model_level: "dimensional" })] });
    expect(rename(otherLevel, "entity", ids.customer, "Customer").ok).toBe(true);
    const takenAttribute = model({ attributes: [attribute(ids.customerId, { name: "CustomerKey" }), attribute(ids.email, { name: "customer_id", is_primary_key: false })] });
    expect(rename(takenAttribute, "attribute", ids.customerId, "customer_id")).toMatchObject({ ok: false, error: { code: "conflict", message: TAKEN_ATTRIBUTE("customer", "customer_id", "CustomerKey") } });
    // another entity's attribute of that name is no clash
    const elsewhere = model({ attributes: [attribute(ids.customerId, { name: "CustomerKey" }), attribute(ids.orderId, { name: "customer_id" })] });
    expect(rename(elsewhere, "attribute", ids.customerId, "customer_id").ok).toBe(true);
    const takenConcept = model({ concepts: [concept(ids.conceptCustomer, { name: "reference data" }), concept(ids.conceptSales, { name: "Reference  Data" })] });
    expect(rename(takenConcept, "concept", ids.conceptCustomer, "Reference Data")).toMatchObject({ ok: false, error: { code: "conflict", message: TAKEN_CONCEPT("Reference Data", "reference data") } });
  });

  it("never refuses a label", () => {
    const two = model({ relationships: [relationship({ label: "Places" }), relationship({ id: uid(1), label: "places" })] });
    expect(rename(two, "relationship", ids.relPlaces, "places").ok).toBe(true);
  });

  it("refuses a proposal that changed meanwhile as a stale version", () => {
    expect(rename(model(), "entity", ids.customer, "Kunde")).toMatchObject({ ok: false, error: { code: "stale_version", message: PROPOSAL_CHANGED } });
    expect(rename(model({ namingRules: [] }), "entity", ids.customer, "Customer")).toMatchObject({ ok: false, error: { code: "stale_version", message: NO_PROPOSAL } });
    expect(rename(model(), "entity", ids.customer, "Customer", 2)).toMatchObject({ ok: false, error: { code: "stale_version" } });
    expect(rename(model(), "entity", uid(9), "Customer")).toMatchObject({ ok: false, error: { code: "not_found" } });
  });

  it("judges a module's entity by the kind the module gives", () => {
    const m = model({ entities: [entity(ids.customer, { name: "dim customer", model_level: "dimensional" }), entity(ids.salesOrder)], namingRules: [namingRule("dimension", "title")] });
    const kindOf = (id: string) => (id === ids.customer ? ("dimension" as const) : null);
    expect(renameToProposal(makeCtx(), modeler, { model: m, kindOf }, { target: "entity", id: ids.customer, expectedVersion: 1, to: "Dim Customer" }).ok).toBe(true);
    expect(renameToProposal(makeCtx(), modeler, { model: m }, { target: "entity", id: ids.customer, expectedVersion: 1, to: "Dim Customer" })).toMatchObject({ ok: false, error: { message: NO_PROPOSAL } });
  });

  it("is for those who may edit the model", () => {
    expect(renameToProposal(makeCtx(), access("reader"), { model: model() }, { target: "entity", id: ids.customer, expectedVersion: 1, to: "Customer" })).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });
});
