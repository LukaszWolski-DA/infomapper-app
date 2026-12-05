// Who answers for an item (slice 44, S44-01, S44-02; step 1's Q4, R2 b, R5 a): the inheritance function on the demo with
// slice 44's owners and stewards (CRM: owner Piotr Wiśniewski, steward Anna Nowak; Sales Order: owner Finance team;
// order_header: steward Ewa Zielińska; Customer.email: owner Łukasz), the name rules, and the demo step itself.

import { describe, expect, it } from "vitest";
import { CATALOG_TABLES, catalogLineage, workspaceCatalogItems } from "@/compose/catalog";
import { addLatestDemoData, addNewestDemoData } from "@/compose/seed";
import { buildSeed, SEED_IDS, SEED_USERS } from "@/data/local/seed";
import type { CatalogItem } from "@/domain/catalog/items";
import { workspaceSnapshotOf, type StoredRows } from "@/domain/model/workspace-model";
import type { ModuleTable } from "@/domain/types";
import { INFOCATALOG_RULES } from "@/modules/infocatalog/data/tables";
import { DEMO_PEOPLE } from "@/modules/infocatalog/data/demo";
import { hasResponsibility, normalName, peopleKindOf, peopleList, spelledName } from "@/modules/infocatalog/domain/people";
import { responsibilityIndex, type RoleValue } from "@/modules/infocatalog/domain/responsibility";
import { responsibilityView } from "@/modules/infocatalog/domain/responsibility-view";
import { conditionHolds, conditionLabel, parseCondition, queryLine, workspaceItemLayers, type ConditionOptions } from "@/modules/infocatalog/domain/conditions";
import { facetAnswer, itemKey, workspaceFacetValues } from "@/modules/infocatalog/domain/facets";
import { itemMarkdown } from "@/modules/infocatalog/domain/exports";
import type { CatalogEditor, CatalogEntry } from "@/modules/infocatalog/domain/types";

const WS = SEED_IDS.wsRetailDwh;
const AT = "2026-12-02T10:00:00.000Z";

function demo(change?: (entries: CatalogEntry[]) => void) {
  const db = buildSeed(new Date(AT));
  addNewestDemoData(db, AT);
  const rows = db as unknown as Record<string, unknown[]>;
  const entries = (rows.catalog_entry ?? []) as CatalogEntry[];
  change?.(entries);
  const snapshot = workspaceSnapshotOf<ModuleTable>(db as unknown as StoredRows, WS, Object.fromEntries(CATALOG_TABLES.map((t) => [t, rows[t] ?? []])) as never)!;
  const items = workspaceCatalogItems(snapshot);
  const lineage = catalogLineage(snapshot);
  const index = responsibilityIndex(snapshot, entries);
  const of = (item: CatalogItem) => index.of(item, lineage.target(item));
  return { db, snapshot, items, of, entries, lineage };
}

/** A value as the drawer reads it: the text and where it comes from, with the source's name. */
const shown = (v: RoleValue | undefined) => (v ? [v.text, v.from, v.source?.name ?? null] : undefined);

describe("the inheritance (S44-02)", () => {
  const { snapshot, items, of } = demo();
  const m = snapshot.model;
  const item = (kind: string, test: (i: CatalogItem) => boolean) => items.find((i) => i.kind === kind && test(i))!;
  const crm = m.sourceSystems.find((s) => s.name === "CRM")!;
  const customers = m.sourceTables.find((t) => t.name === "customers")!;
  const orderHeader = m.sourceTables.find((t) => t.name === "order_header")!;
  const salesOrder = m.entities.find((e) => e.name === "Sales Order" && e.model_level === "logical")!;
  const customer = m.entities.find((e) => e.name === "Customer" && e.model_level === "logical")!;

  it("shows a value set here as 'here'", () => {
    const r = of(item("source_system", (i) => i.id === crm.id))!;
    expect(shown(r.owner)).toEqual(["Piotr Wiśniewski", "here", null]);
    expect(shown(r.steward)).toEqual(["Anna Nowak", "here", null]);
    expect(r.sets).toBe("both");
    expect(r.parent).toBeNull();
  });

  it("takes the nearest parent's value along source system → table → column, each role on its own", () => {
    const table = of(item("source_table", (i) => i.id === customers.id))!;
    expect(shown(table.owner)).toEqual(["Piotr Wiśniewski", "parent", "CRM"]);
    expect(table.parent?.name).toBe("CRM");
    const column = m.sourceColumns.find((c) => c.source_table_id === customers.id)!;
    const c = of(item("source_column", (i) => i.id === column.id))!;
    // two steps up: the table sets nothing, so the system's
    expect(shown(c.owner)).toEqual(["Piotr Wiśniewski", "parent", "CRM"]);
    expect(shown(c.steward)).toEqual(["Anna Nowak", "parent", "CRM"]);
    expect(c.parent?.name).toBe("customers");
    expect(c.parent?.place).toEqual({ column: "source_table_id", id: customers.id });
    // order_header sets its steward only; ERP has none, so its owner is not set
    const oh = of(item("source_table", (i) => i.id === orderHeader.id))!;
    expect(shown(oh.steward)).toEqual(["Ewa Zielińska (ERP, outside InfoLabs)", "here", null]);
    expect(shown(oh.owner)).toEqual([null, null, null]);
    const ohColumn = m.sourceColumns.find((x) => x.source_table_id === orderHeader.id)!;
    expect(shown(of(item("source_column", (i) => i.id === ohColumn.id))!.steward)).toEqual(["Ewa Zielińska (ERP, outside InfoLabs)", "parent", "order_header"]);
  });

  it("takes the entity's along entity → attribute, unless the attribute sets its own", () => {
    const attribute = m.attributes.find((a) => a.entity_id === salesOrder.id)!;
    expect(shown(of(item("attribute", (i) => i.id === attribute.id))!.owner)).toEqual(["Finance team", "parent", "Sales Order"]);
    const email = m.attributes.find((a) => a.entity_id === customer.id && a.name === "email")!;
    const r = of(item("attribute", (i) => i.id === email.id))!;
    expect(shown(r.owner)).toEqual(["Łukasz", "here", null]);
    // Customer sets nothing: the placeholder would say "not set"
    expect(shown(r.inherited.owner)).toEqual([null, null, null]);
    expect(shown(r.steward)).toEqual([null, null, null]);
  });

  it("gives the placeholder what the parents give, without the item's own", () => {
    const { snapshot: s, items: xs, of: o } = demo((entries) => {
      const tableId = s0().sourceTables.find((t) => t.name === "customers")!.id;
      const e = entries.find((x) => x.source_table_id === tableId)!;
      e.steward_text = "Kasia Zielińska";
    });
    const column = s.model.sourceColumns.find((c) => c.source_table_id === customers.id)!;
    const c = o(xs.find((i) => i.kind === "source_column" && i.id === column.id)!)!;
    expect(shown(c.steward)).toEqual(["Kasia Zielińska", "parent", "customers"]);
    const t = o(xs.find((i) => i.kind === "source_table" && i.id === customers.id)!)!;
    expect(shown(t.steward)).toEqual(["Kasia Zielińska", "here", null]);
    // set here, the table would otherwise take CRM's
    expect(shown(t.inherited.steward)).toEqual(["Anna Nowak", "parent", "CRM"]);
    expect(shown(t.inherited.owner)).toEqual(["Piotr Wiśniewski", "parent", "CRM"]);
  });

  it("shows a mapping its target attribute's, read only (sets none)", () => {
    const attribute = new Set(m.attributes.filter((a) => a.entity_id === salesOrder.id).map((a) => a.id));
    const mapping = m.mappings.find((x) => attribute.has(x.attribute_id))!;
    const r = of(item("mapping", (i) => i.id === mapping.id))!;
    const a = m.attributes.find((x) => x.id === mapping.attribute_id)!;
    expect(shown(r.owner)).toEqual(["Finance team", "target", `Sales Order.${a.name}`]);
    expect(r.sets).toBe("none");
  });

  it("takes a requirement's owner from the model and never inherits its steward", () => {
    const requirement = snapshot.requirements[0]!;
    const r = of(item("requirement", (i) => i.id === requirement.id))!;
    expect(r.owner.text).toBe(requirement.owner_name?.trim() || null);
    expect(r.owner.from).toBe(requirement.owner_name?.trim() ? "model" : null);
    expect(shown(r.steward)).toEqual([null, null, null]);
    expect(r.sets).toBe("steward");
  });

  it("gives InfoCube's kinds the entry they use: a measure inherits from its fact's entity", () => {
    const fact = items.find((i) => i.kind === "fact")!;
    const { snapshot: s, items: xs, of: o, lineage } = demo((entries) => {
      entries.push({ ...entries[0]!, id: "01900000-0000-7000-8000-000000004401", entity_id: fact.id, source_system_id: null, attribute_id: null, source_table_id: null, description: null, tags: [], examples: [], owner_text: "Sales controlling", steward_text: null });
    });
    expect(shown(o(xs.find((i) => i.kind === "fact" && i.id === fact.id)!)!.owner)).toEqual(["Sales controlling", "here", null]);
    const entityOf = new Map(s.model.attributes.map((a) => [a.id, a.entity_id]));
    const measure = xs.find((i) => i.kind === "measure" && entityOf.get(lineage.target(i)?.id ?? "") === fact.id)!;
    expect(measure).toBeTruthy();
    expect(shown(o(measure)!.owner)).toEqual(["Sales controlling", "parent", fact.name]);
  });

  it("gives no Responsibility to a concept, a relationship, a classification, a stereotype or a dimensional mapping (R5 a)", () => {
    for (const kind of ["concept", "relationship", "classification", "stereotype", "cube_mapping"]) {
      const found = items.find((i) => i.kind === kind)!;
      expect(found, kind).toBeTruthy();
      expect(of(found), kind).toBeNull();
    }
  });

  it("shows a change on a parent at once on every child that inherits", () => {
    const { snapshot: s, items: xs, of: o } = demo((entries) => {
      const crmId = s0().sourceSystems.find((x) => x.name === "CRM")!.id;
      entries.find((e) => e.source_system_id === crmId)!.owner_text = "Data office";
    });
    const tableIds = new Set(s.model.sourceTables.filter((t) => t.source_system_id === crm.id).map((t) => t.id));
    const children = xs.filter((i) => (i.kind === "source_table" && tableIds.has(i.id)) || (i.kind === "source_column" && tableIds.has(s.model.sourceColumns.find((c) => c.id === i.id)!.source_table_id)));
    expect(children.length).toBeGreaterThan(2);
    for (const child of children) expect(o(child)!.owner.text).toBe("Data office");
  });
});

/** The seed's Retail model, for the changes made before a snapshot. */
function s0() {
  const db = buildSeed(new Date(AT));
  addNewestDemoData(db, AT);
  return workspaceSnapshotOf<ModuleTable>(db as unknown as StoredRows, WS, {} as never)!.model;
}

describe("the names (S44-01, R2 b)", () => {
  it("folds white space and keeps the text otherwise", () => {
    expect(normalName("  Finance \t  team \n")).toBe("Finance team");
    expect(normalName("   ")).toBe("");
  });

  it("gives a typed name the known spelling by the tags' folding: letter case and accents", () => {
    const known = ["Finance team", "Łukasz", "Ewa Zielińska"];
    expect(spelledName("finance TEAM", known)).toBe("Finance team");
    expect(spelledName("Lukasz", known)).toBe("Łukasz");
    expect(spelledName("ewa  zielinska", known)).toBe("Ewa Zielińska");
    expect(spelledName("Ewa Zielińska (ERP)", known)).toBe("Ewa Zielińska (ERP)");
  });

  it("suggests members first, then the names used, one per folded name, sorted", () => {
    expect(peopleList(["Łukasz", "Anna Nowak"], ["Lukasz", "finance team", "Finance Team", " Anna  Nowak "])).toEqual(["Anna Nowak", "finance team", "Łukasz"]);
  });

  it("says what each kind may set", () => {
    expect(peopleKindOf({ column: "source_column_id", id: "x" })).toBe("both");
    expect(peopleKindOf({ column: "requirement_id", id: "x" })).toBe("steward");
    expect(peopleKindOf({ column: "mapping_id", id: "x" })).toBe("none");
    expect(peopleKindOf(null)).toBe("none");
    expect(hasResponsibility({ column: "mapping_id", id: "x" })).toBe(true);
    expect(hasResponsibility({ column: "concept_id", id: "x" })).toBe(false);
    expect(hasResponsibility(null)).toBe(false);
  });
});

describe("the demo step (PRD section 3)", () => {
  const { db, entries } = demo();
  const editors = (db as unknown as { catalog_editor: CatalogEditor[] }).catalog_editor;

  it("sets the PRD's owners and stewards on four entries that pass the table's rules", () => {
    const withPeople = entries.filter((e) => e.owner_text || e.steward_text);
    expect(withPeople).toHaveLength(DEMO_PEOPLE.length);
    expect(withPeople.map((e) => [e.owner_text, e.steward_text]).sort()).toEqual(DEMO_PEOPLE.map((d) => [d.owner, d.steward]).sort());
    for (const e of entries) for (const check of INFOCATALOG_RULES.catalog_entry.checks!) expect(check.test(e as never), `${e.id} ${check.name}`).toBe(true);
  });

  it("makes Piotr Wiśniewski a catalog editor of InfoMate, granted by Łukasz", () => {
    expect(editors.map((e) => [e.organization_id, e.user_id, e.created_by, e.deleted_at])).toEqual([[SEED_IDS.orgInfoMate, SEED_USERS.piotr.id, SEED_USERS.lukasz.id, null]]);
  });

  it("runs once, and never in slice 43's demo", () => {
    expect(addNewestDemoData(db, AT)).toBe(false);
    const before = buildSeed(new Date(AT));
    addLatestDemoData(before, AT);
    const rows = before as unknown as { catalog_entry: CatalogEntry[]; catalog_editor?: CatalogEditor[] };
    expect(rows.catalog_entry.every((e) => !e.owner_text && !e.steward_text)).toBe(true);
    expect(rows.catalog_editor ?? []).toEqual([]);
  });
});

describe("the drawer's view and the dialog's placeholders (S44-02, step 3)", () => {
  const { snapshot, items, of } = demo();
  const m = snapshot.model;
  const at = (kind: string, id: string) => items.find((i) => i.kind === kind && i.id === id)!;
  const refOf = (s: { place: { column: string; id: string } }) => ({ kind: s.place.column.replace(/_id$/, ""), id: s.place.id });

  it("says what an empty field would inherit, from where, or that nothing would", () => {
    const customers = m.sourceTables.find((t) => t.name === "customers")!;
    const column = m.sourceColumns.find((c) => c.source_table_id === customers.id)!;
    const table = responsibilityView(of(at("source_table", customers.id))!, true, refOf);
    expect([table.owner.placeholder, table.steward.placeholder]).toEqual(["Empty: inherit from CRM (Piotr Wiśniewski)", "Empty: inherit from CRM (Anna Nowak)"]);
    const col = responsibilityView(of(at("source_column", column.id))!, true, refOf);
    expect(col.owner.placeholder).toBe("Empty: inherit from customers (Piotr Wiśniewski, set on CRM)");
    expect(col.owner.source).toEqual({ name: "CRM", ref: { kind: "source_system", id: m.sourceSystems.find((s) => s.name === "CRM")!.id } });
    const crm = responsibilityView(of(at("source_system", m.sourceSystems.find((s) => s.name === "CRM")!.id))!, true, refOf);
    expect([crm.owner.placeholder, crm.own]).toEqual(["A person or a group", { owner: "Piotr Wiśniewski", steward: "Anna Nowak" }]);
    const salesOrder = m.entities.find((e) => e.name === "Sales Order" && e.model_level === "logical")!;
    const attribute = m.attributes.find((a) => a.entity_id === salesOrder.id)!;
    expect(responsibilityView(of(at("attribute", attribute.id))!, true, refOf).steward.placeholder).toBe("Empty: inherit from Sales Order (not set)");
  });

  it("gives a mapping and a requirement their kinds, and never a mapping's button", () => {
    const attribute = new Set(m.attributes.map((a) => a.id));
    const mapping = m.mappings.find((x) => attribute.has(x.attribute_id))!;
    const v = responsibilityView(of(at("mapping", mapping.id))!, true, refOf);
    expect([v.kind, v.writable]).toEqual(["mapping", false]);
    const r = responsibilityView(of(at("requirement", snapshot.requirements[0]!.id))!, true, refOf);
    expect([r.kind, r.writable, r.own]).toEqual(["requirement", true, { owner: null, steward: null }]);
    expect(responsibilityView(of(at("requirement", snapshot.requirements[0]!.id))!, false, refOf).writable).toBe(false);
  });
});

describe("search, facet, condition, query line and Markdown (S44-04, S44-05)", () => {
  const { snapshot, items } = demo();
  const lineage = catalogLineage(snapshot);
  const input = { index: lineage.index, lookup: lineage.requirements.lookup, target: lineage.target };
  const m = snapshot.model;
  const crm = items.find((i) => i.kind === "source_system" && i.name === "CRM")!;
  const salesOrder = m.entities.find((e) => e.name === "Sales Order" && e.model_level === "logical")!;

  it("gives every item its effective people, and searches only the names set on the item itself", () => {
    expect(crm.people).toEqual({ owner: "Piotr Wiśniewski", steward: "Anna Nowak" });
    expect(crm.fields.other).toEqual(expect.arrayContaining(["Piotr Wiśniewski", "Anna Nowak"]));
    const column = items.find((i) => i.kind === "source_column" && m.sourceColumns.find((c) => c.id === i.id)?.source_table_id === m.sourceTables.find((t) => t.name === "customers")!.id)!;
    expect(column.people).toEqual({ owner: "Piotr Wiśniewski", steward: "Anna Nowak" });
    expect(column.fields.other).not.toContain("Piotr Wiśniewski");
    expect(items.find((i) => i.kind === "concept")!.people).toBeUndefined();
  });

  it("counts Sales Order and its attributes under 'Finance team', grouped by folding", () => {
    const values = workspaceFacetValues(snapshot, items, input);
    const finance = items.filter((i) => values.get(itemKey(i))?.some((v) => v.token === "owner:finance team"));
    expect(finance.map((i) => i.kind).sort()).toEqual(["entity", ...m.attributes.filter((a) => a.entity_id === salesOrder.id).map(() => "attribute"), ...m.mappings.filter((x) => m.attributes.find((a) => a.id === x.attribute_id)?.entity_id === salesOrder.id).map(() => "mapping")].sort());
    const answer = facetAnswer(values, items, ["owner:finance team"]);
    expect(answer.labels).toEqual([{ token: "owner:finance team", text: "Finance team" }]);
    expect(answer.facets.find((f) => f.key === "owner")!.options.find((o) => o.token === "owner:finance team")!.count).toBe(finance.length);
  });

  it("answers has / has no owner or steward by the effective value, with the chips' and the query line's words", () => {
    const options: ConditionOptions = new Map();
    const layers = workspaceItemLayers(snapshot, items, input, options);
    const noOwner = parseCondition("no.people.role:owner")!;
    const noSteward = parseCondition("no.people.role:steward")!;
    const noBoth = parseCondition("no.people")!;
    expect(conditionHolds(layers.get(itemKey(crm)), noOwner)).toBe(false);
    const salesItem = items.find((i) => i.kind === "entity" && i.id === salesOrder.id)!;
    expect([conditionHolds(layers.get(itemKey(salesItem)), noOwner), conditionHolds(layers.get(itemKey(salesItem)), noSteward), conditionHolds(layers.get(itemKey(salesItem)), noBoth)]).toEqual([false, true, false]);
    // a concept has no Responsibility: it drops out under "has" and "has no" alike
    expect(conditionHolds(layers.get(itemKey(items.find((i) => i.kind === "concept")!)), noBoth)).toBe(false);
    expect([conditionLabel(noOwner, options), conditionLabel(noSteward, options), conditionLabel(noBoth, options), conditionLabel(parseCondition("has.people.role:owner")!, options)]).toEqual(["Has no owner", "Has no steward", "Has no owner or steward", "Has owner"]);
    const line = queryLine({ kind: null, q: "", workspace: null, facets: [{ token: "owner:finance team", text: "Finance team", facet: "owner" }], conditions: [noOwner, noBoth], options });
    expect(line).toBe('owner or steward = "Finance team" AND has no owner AND has no owner or steward');
  });

  it("writes '## Responsibility' between Impact and Catalog, escaped, 'Not set' when empty", () => {
    const base = { name: "CRM", kindLabel: "Source system", path: "", workspace: "W", organization: "O", details: { facts: [], texts: [], groups: [] }, lineage: null, impact: { layers: [], total: 0 }, generated: "2026-12-02T10:00:00Z", timeText: (x: string) => x, catalog: { kind: "entry" as const, writable: false, personalData: false, organization: "O", entry: null } };
    const r = responsibilityView(demo().of(crm)!, false, () => null);
    const text = itemMarkdown({ ...base, responsibility: r }).text;
    expect(text).toContain("## Impact\n\nWhat depends on it.\n\nNothing depends on it yet.\n\n## Responsibility\n\n- **Owner:** Piotr Wiśniewski (set here)\n- **Data steward:** Anna Nowak (set here)\n\n## Catalog");
    const notSet = itemMarkdown({ ...base, responsibility: { ...r, owner: { text: null, from: null, source: null, placeholder: "" }, steward: { text: "*Ewa* [ERP]", from: "parent", source: { name: "CRM", ref: null }, placeholder: "" } } }).text;
    expect(notSet).toContain("- **Owner:** Not set\n- **Data steward:** \\*Ewa\\* \\[ERP\\] (inherited from CRM)");
    expect(itemMarkdown({ ...base, responsibility: null }).text).not.toContain("## Responsibility");
  });
});
