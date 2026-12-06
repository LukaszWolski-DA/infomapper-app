// Completeness of an item's metadata (slice 45, S45-01 to S45-05; step 1's Q1 to Q6 as answered: Q-A a, Q-B a, Q-C a,
// Q-D a) on the demo with slice 44's owners and stewards: every check per kind met and missing, inherited people, the
// description from a comment, a note or the entry, a column not needed or retired, an entity without attributes, personal
// data with and without a Data quality rule by scope; the facets Tag and Completeness with their counts, the condition
// "Catalog entry", the query line, the results' mark, an item's Markdown and the lineage table's Show.

import { describe, expect, it } from "vitest";
import { CATALOG_TABLES, catalogLineage, workspaceCatalogItems } from "@/compose/catalog";
import { addNewestDemoData } from "@/compose/seed";
import { buildSeed, SEED_IDS } from "@/data/local/seed";
import type { DevDb } from "@/data/local/schema";
import type { CatalogItem } from "@/domain/catalog/items";
import { workspaceSnapshotOf, type StoredRows } from "@/domain/model/workspace-model";
import type { ModuleTable, RequirementLink } from "@/domain/types";
import { bandOf, completenessIndex, meterTitle } from "@/modules/infocatalog/domain/completeness";
import { conditionHolds, conditionLabel, parseCondition, queryLine, workspaceItemLayers, type ConditionOptions } from "@/modules/infocatalog/domain/conditions";
import { FACETS, facetAnswer, filtersOf, itemKey, parseFilter, workspaceFacetValues } from "@/modules/infocatalog/domain/facets";
import { itemMarkdown, tableCsv, tableMarkdown } from "@/modules/infocatalog/domain/exports";
import { lineageTableRows, SHOW_KEYS } from "@/modules/infocatalog/domain/lineage-table";
import { tableRowsOut } from "@/modules/infocatalog/domain/table-view";
import { resultCompleteness } from "@/modules/infocatalog/domain/view";
import type { CatalogEntry } from "@/modules/infocatalog/domain/types";

const WS = SEED_IDS.wsRetailDwh;
const AT = "2026-12-06T10:00:00.000Z";

function demo(change?: (db: DevDb, rows: Record<string, unknown[]>) => void) {
  const db = buildSeed(new Date(AT));
  addNewestDemoData(db, AT);
  const rows = db as unknown as Record<string, unknown[]>;
  change?.(db, rows);
  const snapshot = workspaceSnapshotOf<ModuleTable>(db as unknown as StoredRows, WS, Object.fromEntries(CATALOG_TABLES.map((t) => [t, rows[t] ?? []])) as never)!;
  const items = workspaceCatalogItems(snapshot);
  const lineage = catalogLineage(snapshot);
  const entries = (rows.catalog_entry ?? []) as CatalogEntry[];
  const of = completenessIndex(snapshot, { index: lineage.index, lookup: lineage.requirements.lookup }, entries);
  const find = (kind: string, name: string, path?: string) => items.find((i) => i.kind === kind && i.name === name && (!path || i.path.startsWith(path)))!;
  const checks = (item: CatalogItem) => of(item)!.checks.map((c) => `${c.met ? "✓" : "○"} ${c.label}`);
  return { db, snapshot, items, lineage, entries, of, find, checks };
}

describe("the checks per kind (S45-01)", () => {
  const { of, find, checks, items } = demo();

  it("an entity: Definition, Owner, Data steward, every attribute fed; the unfed counted when missing", () => {
    // Sales Order's owner is Finance team (slice 44's demo); two of its attributes have no mapping
    expect(checks(find("entity", "Sales Order"))).toEqual(["✓ Definition", "✓ Owner", "○ Data steward", "○ 2 attributes not fed"]);
    expect(of(find("entity", "Product"))!.checks.map((c) => c.fix)).toEqual(["InfoMapper", "the catalog entry", "the catalog entry", "InfoMapper: map or calculate them"]);
  });

  it("an attribute: inherited people count as met; the rule only with personal data", () => {
    // order_number inherits Sales Order's owner
    expect(checks(find("attribute", "order_number", "Sales Order"))).toEqual(["✓ Definition", "✓ Fed (mapped or calculated)", "✓ Owner", "○ Data steward"]);
    expect(of(find("attribute", "order_number", "Sales Order"))!.checks.find((c) => c.key === "steward")!.fix).toBe("the catalog entry, or its entity");
    expect(checks(find("attribute", "first_name"))).toContain("○ Personal data covered by a rule");
    // email's own requirement REQ-103 is a Data quality rule
    expect(checks(find("attribute", "email", "Customer"))).toContain("✓ Personal data covered by a rule");
    expect(checks(find("attribute", "segment_code"))).toEqual(["✓ Definition", "○ Fed (mapped or calculated)", "○ Owner", "○ Data steward"]);
  });

  it("a source table and a column: description, people from the system, used", () => {
    expect(checks(find("source_table", "customers"))).toEqual(["✓ Description", "✓ Owner", "✓ Data steward", "✓ Used by the model"]);
    expect(of(find("source_table", "customers"))).toMatchObject({ met: 4, total: 4 });
    expect(checks(find("source_table", "items"))).toEqual(["○ Description", "○ Owner", "○ Data steward", "○ Used by the model"]);
    expect(of(find("source_table", "items"))!.checks.map((c) => c.fix)).toEqual(["the import’s comment, or the catalog entry", "the catalog entry, or its system", "the catalog entry, or its system", "InfoMapper: a mapping"]);
    expect(checks(find("source_column", "fname"))).toEqual(["○ Description", "✓ Owner", "✓ Data steward", "✓ Used, or marked not needed"]);
    expect(of(find("source_column", "segment"))!.checks.at(-1)).toMatchObject({ met: false, fix: "InfoMapper: a mapping, or Not needed" });
    expect(of(find("source_column", "segment"))!.checks[1]!.fix).toBe("the catalog entry, or its table or system");
  });

  it("a requirement: the model's owner, its steward, traced", () => {
    const req = items.find((i) => i.kind === "requirement" && i.name.startsWith("REQ-101"))!;
    expect(checks(req)).toEqual(["✓ Owner", "○ Data steward", "✓ Traced to the model"]);
    expect(of(req)!.checks.map((c) => c.fix)).toEqual(["InfoMapper, on the requirement", "the catalog entry", "InfoMapper: link it to the model"]);
  });

  it("no completeness for the other kinds (A7.4)", () => {
    for (const kind of ["concept", "relationship", "mapping", "source_system", "classification", "stereotype", "fact", "dimension", "measure", "key", "cube_mapping"])
      for (const i of items.filter((x) => x.kind === kind)) expect(of(i)).toBeNull();
  });

  it("the meter's title names what is missing", () => {
    expect(meterTitle(of(find("entity", "Sales Order"))!)).toBe("Completeness of the metadata: 2 of 4 filled; missing: Data steward, 2 attributes not fed");
    expect(meterTitle(of(find("source_table", "customers"))!)).toBe("Completeness of the metadata: 4 of 4 filled");
  });
});

describe("what meets a check (Q-A, Q-B, P1.4, P1.5)", () => {
  it("a description: the import's comment, the modeller's note or the entry's description (Q-A a)", () => {
    const { checks, find } = demo((db) => {
      db.source_table.find((t) => t.name === "items")!.comment = "Item master";
      db.source_column.find((c) => c.name === "fname")!.note_text = "Given name, as typed by the agent";
      db.source_column.find((c) => c.name === "lname")!.comment = "  ";
    });
    expect(checks(find("source_table", "items"))[0]).toBe("✓ Description");
    expect(checks(find("source_column", "fname"))[0]).toBe("✓ Description");
    expect(checks(find("source_column", "lname"))[0]).toBe("○ Description");
  });

  it("a column marked Not needed, or retired, counts as used", () => {
    const { checks, find } = demo((db) => {
      db.source_column.find((c) => c.name === "segment")!.not_needed = true;
      db.source_column.find((c) => c.name === "updated_ts")!.retired_since = AT;
    });
    expect(checks(find("source_column", "segment")).at(-1)).toBe("✓ Used, or marked not needed");
    expect(checks(find("source_column", "updated_ts")).at(-1)).toBe("✓ Used, or marked not needed");
  });

  it("a Data quality rule by scope (Q-B a): through a mapping of the attribute, never through its entity alone", () => {
    const base = demo();
    const dq = base.snapshot.requirements.find((r) => r.key === "REQ-103")!;
    const need = base.snapshot.requirements.find((r) => r.key === "REQ-101")!;
    const customer = base.snapshot.model.entities.find((e) => e.name === "Customer" && e.model_level === "logical")!;
    const firstName = base.snapshot.model.attributes.find((a) => a.entity_id === customer.id && a.name === "first_name")!;
    const mapping = base.lineage.requirements.lookup.mappingsOfAttribute.get(firstName.id)![0]!;
    const linkTo = (requirement: string, at: Partial<RequirementLink>) => (db: DevDb) => {
      const like = db.requirement_link[0]!;
      db.requirement_link.push({ ...like, id: "0193a000-0000-7000-8000-000000004501", requirement_id: requirement, entity_id: null, attribute_id: null, mapping_id: null, source_table_id: null, source_column_id: null, deleted_at: null, ...at });
    };
    const ruleOf = (change: (db: DevDb) => void) => {
      const d = demo(change);
      return d.checks(d.find("attribute", "first_name")).at(-1);
    };
    expect(ruleOf(linkTo(dq.id, { mapping_id: mapping.id }))).toBe("✓ Personal data covered by a rule");
    // slice 4b-1: an entity link does not bring its attributes into the scope
    expect(ruleOf(linkTo(dq.id, { entity_id: customer.id }))).toBe("○ Personal data covered by a rule");
    // a requirement of another kind is no rule
    expect(ruleOf(linkTo(need.id, { attribute_id: firstName.id }))).toBe("○ Personal data covered by a rule");
  });

  it("an entity without attributes meets 'Every attribute fed' (P1.5); a requirement without links is not traced", () => {
    const { checks, find, items } = demo((db, rows) => {
      const country = db.entity.find((e) => e.name === "Country")!;
      for (const a of db.attribute) if (a.entity_id === country.id) a.deleted_at = AT;
      const r101 = db.requirement.find((r) => r.key === "REQ-105")!;
      for (const k of (rows.requirement_link as RequirementLink[])) if (k.requirement_id === r101.id) k.deleted_at = AT;
    });
    expect(checks(find("entity", "Country")).at(-1)).toBe("✓ Every attribute fed");
    expect(checks(items.find((i) => i.kind === "requirement" && i.name.startsWith("REQ-105"))!).at(-1)).toBe("○ Traced to the model");
  });
});

describe("the results' mark (S45-01)", () => {
  const { of, find } = demo();
  it("'{met}/{total} filled' only while something is missing", () => {
    expect(resultCompleteness(of(find("entity", "Sales Order")))).toEqual({ text: "2/4 filled", title: "Completeness: 2 of 4 filled" });
    expect(resultCompleteness(of(find("source_table", "customers")))).toBeNull();
    expect(resultCompleteness(null)).toBeNull();
  });
});

describe("the facets Tag and Completeness (S45-02, S45-03)", () => {
  const { snapshot, items, lineage, of, find } = demo();
  const values = workspaceFacetValues(snapshot, items, { index: lineage.index, lookup: lineage.requirements.lookup, target: lineage.target }, of);
  const tokens = (i: CatalogItem) => (values.get(itemKey(i)) ?? []).map((v) => v.token);

  it("the order: Classification, Tag, Status, System, Owner or steward, Completeness, Gaps", () => {
    expect(FACETS.map((f) => f.label)).toEqual(["Classification", "Tag", "Status", "System", "Owner or steward", "Completeness", "Gaps"]);
  });

  it("an item's tags (its own entry's) and its completeness band", () => {
    expect(tokens(find("source_table", "customers"))).toEqual(expect.arrayContaining(["comp:complete"]));
    expect(tokens(find("entity", "Customer"))).toEqual(expect.arrayContaining(["tag:core", "comp:missing2"]));
    expect(tokens(find("source_column", "fname"))).toContain("comp:missing1");
    // a kind without completeness has no value
    expect(tokens(items.find((i) => i.kind === "concept")!).some((t) => t.startsWith("comp:"))).toBe(false);
    expect(values.get(itemKey(find("entity", "Customer")))!.find((v) => v.token === "tag:core")!.label).toBe("#Core");
  });

  it("the tokens read from an address", () => {
    expect(parseFilter("tag:Contact Data")).toBe("tag:contact data");
    expect(parseFilter("comp:missing2")).toBe("comp:missing2");
    expect(parseFilter("comp:half")).toBeNull();
    expect(filtersOf(["comp:complete", "tag:", "tag:CRM"])).toEqual(["comp:complete", "tag:crm"]);
  });

  it("live counts, the values in their own order, kinds without completeness out while a value is ticked", () => {
    const answer = facetAnswer(values, items, []);
    const comp = answer.facets.find((f) => f.key === "comp")!;
    expect(comp.options.map((o) => o.label)).toEqual(["Complete", "Missing 1", "Missing 2 or more"]);
    const bands = new Map<string, number>();
    for (const i of items) {
      const c = of(i);
      if (c) bands.set(bandOf(c), (bands.get(bandOf(c)) ?? 0) + 1);
    }
    expect(comp.options.map((o) => o.count)).toEqual([bands.get("complete"), bands.get("missing1"), bands.get("missing2")]);
    const ticked = facetAnswer(values, items, ["comp:complete"]);
    const kept = items.filter(ticked.keep);
    expect(kept.length).toBe(bands.get("complete"));
    expect(kept.every((i) => of(i) !== null)).toBe(true);
    // the Tag facet's counts respect Completeness
    const tag = ticked.facets.find((f) => f.key === "tag")!;
    expect(tag.options.find((o) => o.token === "tag:core")?.count ?? 0).toBe(kept.filter((i) => i.tags?.some((t) => t.toLowerCase() === "core")).length);
  });

  it("the query line: tag = #Core, completeness in (…)", () => {
    const line = queryLine({
      kind: null,
      q: "",
      workspace: null,
      facets: [
        { token: "tag:core", text: "#Core", facet: "tag" },
        { token: "tag:contact data", text: "#Contact data", facet: "tag" },
        { token: "comp:missing1", text: "Missing 1", facet: "comp" },
      ],
      conditions: [],
      options: new Map(),
    });
    expect(line).toBe('tag in (#Core, "#Contact data") AND completeness = "Missing 1"');
  });
});

describe("the condition 'Catalog entry' (S45-03)", () => {
  const { snapshot, items, lineage, find } = demo();
  const options: ConditionOptions = new Map();
  const layers = workspaceItemLayers(snapshot, items, { index: lineage.index, lookup: lineage.requirements.lookup, target: lineage.target }, options);
  const has = parseCondition("has.entry")!;
  const no = parseCondition("no.entry")!;

  it("reads the token, its chip and its query words, without a 'where'", () => {
    expect(parseCondition("has.entry.tag:core")).toBeNull();
    expect(conditionLabel(has, options)).toBe("Has catalog entry");
    expect(conditionLabel(no, options)).toBe("Has no catalog entry");
    expect(queryLine({ kind: null, q: "", workspace: null, facets: [], conditions: [has, no], options })).toBe("has catalog entry AND has no catalog entry");
  });

  it("an item with an entry, one without, and a dimensional mapping under neither", () => {
    const customer = layers.get(itemKey(find("entity", "Customer")));
    const product = layers.get(itemKey(find("entity", "Product")));
    expect([conditionHolds(customer, has), conditionHolds(customer, no)]).toEqual([true, false]);
    expect([conditionHolds(product, has), conditionHolds(product, no)]).toEqual([false, true]);
    for (const i of items.filter((x) => x.kind === "cube_mapping")) expect([conditionHolds(layers.get(itemKey(i)), has), conditionHolds(layers.get(itemKey(i)), no)]).toEqual([false, false]);
  });
});

describe("an item's Markdown (S45-05, Q-D a)", () => {
  const { of, find } = demo();
  const base = {
    name: "Sales Order",
    kindLabel: "Entity",
    path: "Sales · Object",
    workspace: "Retail Co – DWH",
    organization: "InfoMate",
    details: { facts: [], texts: [], groups: [] },
    lineage: null,
    impact: null,
    generated: "2026-12-06T11:00+01:00",
    timeText: () => "2026-12-06 11:00",
    catalog: { kind: "entry" as const, writable: false, personalData: false, organization: "InfoMate", entry: null },
  };
  it("'## Completeness' last, after '## Catalog', as a task list with the hints of the gaps", () => {
    const text = itemMarkdown({ ...base, completeness: of(find("entity", "Sales Order")) }).text;
    expect(text.indexOf("## Catalog")).toBeLessThan(text.indexOf("## Completeness"));
    expect(text.endsWith("## Completeness\n\n2 of 4 filled.\n\n- [x] Definition\n- [x] Owner\n- [ ] Data steward (the catalog entry)\n- [ ] 2 attributes not fed (InfoMapper: map or calculate them)\n")).toBe(true);
  });
  it("no section for a kind without", () => {
    expect(itemMarkdown({ ...base, completeness: null }).text).not.toContain("## Completeness");
  });
});

describe("the lineage table's Show: Tags, Owner and steward (S45-04, Q-C a)", () => {
  const { snapshot, items, lineage } = demo();
  const byRef = new Map(items.map((i) => [`${i.kind}:${i.id}`, i]));
  const ws = { snapshot, index: lineage.index, requirements: lineage.requirements, target: lineage.target, ref: lineage.ref, item: (r: { kind: string; id: string }) => byRef.get(`${r.kind}:${r.id}`) };
  const rows = (show: readonly (typeof SHOW_KEYS)[number][]) =>
    lineageTableRows({ workspaces: [ws], start: { kind: "scope" }, columns: ["table", "entity", "attr"], show, gapsOnly: false, relatedTo: null, filter: "", sort: null });
  const exportOf = (show: readonly (typeof SHOW_KEYS)[number][]) => ({ rows: rows(show), show, startFrom: "Everything in the scope", fileStem: "all", scope: "Workspace: Retail Co – DWH", relatedTo: null, rowFilter: "", gapsOnly: false, organization: "InfoMate", generated: "x" });

  it("off by default; ticked, each column's item shows its tags and its people", () => {
    expect(tableRowsOut(rows([]), false).rows.some((r) => r.c.some((c) => c.tg || c.pp))).toBe(false);
    const on = tableRowsOut(rows(["tags", "people"]), false).rows;
    const customerRow = on.find((r) => r.c[1]!.t === "Customer" && r.c[0]!.t === "customers")!;
    expect(customerRow.c[1]!.tg).toEqual(["Core", "CRM"]);
    expect(on.some((r) => r.c[0]!.t === "customers" && r.c[0]!.pp === "Owner: Piotr Wiśniewski · Steward: Anna Nowak")).toBe(true);
  });

  it("the exports carry what Show shows, per ticked column", () => {
    const csv = tableCsv(exportOf(["tags", "people"])).text;
    expect(csv.split("\r\n")[0]).toBe("﻿Source table;Source table tags;Source table owner;Source table steward;Entity;Entity tags;Entity owner;Entity steward;Attribute;Attribute tags;Attribute owner;Attribute steward");
    expect(tableMarkdown(exportOf([])).text).not.toContain("tags");
  });
});

