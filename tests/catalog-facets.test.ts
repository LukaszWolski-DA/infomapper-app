// The facet filters (slice 40, step 4, S40-03; C6, C7, § 2.7 to § 2.10) on the demo: each item's values, the tokens read
// from an address (malformed ones dropped), any within a facet and all across facets, the counts that respect every
// other filter and the kind tab, the tabs' counts, and a value no item in scope has dropped from the answer.

import { describe, expect, it } from "vitest";
import { CATALOG_TABLES, CATALOG_TABS, catalogLineage, workspaceCatalogItems } from "@/compose/catalog";
import { addSeedDemoData } from "@/compose/seed";
import { buildSeed, SEED_IDS } from "@/data/local/seed";
import type { DevDb } from "@/data/local/schema";
import type { CatalogItem } from "@/domain/catalog/items";
import { workspaceSnapshotOf, type StoredRows, type WorkspaceSnapshot } from "@/domain/model/workspace-model";
import type { ModuleTable } from "@/domain/types";
import { addressOf, stateOf } from "@/modules/infocatalog/domain/address";
import { facetAnswer, filtersOf, FILTERS_MAX, itemKey, parseFilter, workspaceFacetValues, type FacetValue } from "@/modules/infocatalog/domain/facets";
import { ALL_TAB, catalogIndex, searchCatalog, textMatches } from "@/modules/infocatalog/domain/search";

const AT = "2026-11-28T10:00:00.000Z";
const snapshotOf = (db: DevDb, ws: string): WorkspaceSnapshot<ModuleTable> => {
  const rows = db as unknown as Record<string, unknown[]>;
  return workspaceSnapshotOf<ModuleTable>(db as unknown as StoredRows, ws, Object.fromEntries(CATALOG_TABLES.map((t) => [t, rows[t] ?? []])) as never)!;
};
const db = buildSeed(new Date(AT));
addSeedDemoData(db, AT);
// a column marked "not needed" is no gap (§ 2.7)
const notNeeded = db.source_column.find((c) => c.name === "updated_ts")!;
notNeeded.not_needed = true;
const retail = snapshotOf(db, SEED_IDS.wsRetailDwh);
const items = workspaceCatalogItems(retail);
const lineage = catalogLineage(retail);
const values = workspaceFacetValues(retail, items, { index: lineage.index, lookup: lineage.requirements.lookup, target: lineage.target });
const index = catalogIndex(items, CATALOG_TABS, [retail.workspace.id]);
const find = (kind: string, name: string) => items.find((i) => i.kind === kind && i.name === name)!;
const tokens = (item: CatalogItem) => (values.get(itemKey(item)) ?? []).map((v) => v.token).sort();
const valueOf = (item: CatalogItem, token: string): FacetValue | undefined => values.get(itemKey(item))?.find((v) => v.token === token);

describe("each item's facet values", () => {
  it("a column: its classifications by code, its system, its gap", () => {
    const email = find("source_column", "email_addr");
    expect(tokens(email)).toEqual(["class:PII", "system:crm"]);
    expect(valueOf(email, "class:PII")!.label).toBe("Personal data (PII)");
    expect(tokens(find("source_column", "segment"))).toEqual(["gap:unmapped", "system:crm"]);
  });

  it("'Not mapped' leaves out a column marked not needed", () => {
    expect(tokens(items.find((i) => i.kind === "source_column" && i.id === notNeeded.id)!)).not.toContain("gap:unmapped");
  });

  it("an attribute: its systems through its sources; 'Not mapped' by the one rule (no mapping, feed or calculation)", () => {
    expect(tokens(find("attribute", "email"))).toEqual(expect.arrayContaining(["system:crm", "system:web"]));
    expect(tokens(find("attribute", "email"))).not.toContain("gap:unmapped");
    expect(tokens(find("attribute", "segment_code"))).toContain("gap:unmapped");
  });

  it("statuses: a mapping's and a requirement's, grouped", () => {
    const draft = items.find((i) => i.kind === "mapping" && i.name.startsWith("web_users.email"))!;
    expect(valueOf(draft, "status:mapping.draft")).toEqual({ token: "status:mapping.draft", label: "Draft", group: "Mappings" });
    const req = items.find((i) => i.kind === "requirement" && i.name.startsWith("REQ-101"))!;
    expect(valueOf(req, "status:requirement.agreed")).toEqual({ token: "status:requirement.agreed", label: "Agreed", group: "Requirements" });
  });

  it("'No definition' only for the kinds whose definition the modeller writes (C6), never a table or a column", () => {
    const product = find("entity", "Product");
    expect(tokens(product)).toContain("gap:nodef");
    expect(tokens(find("entity", "Customer"))).not.toContain("gap:nodef");
    const physical = items.filter((i) => i.kind === "source_table" || i.kind === "source_column" || i.kind === "mapping");
    expect(physical.some((i) => tokens(i).includes("gap:nodef"))).toBe(false);
  });
});

describe("the tokens in an address (C7)", () => {
  it("keeps well-formed tokens, normalised, each once, at most 20; drops the rest", () => {
    expect(parseFilter("class:PII")).toBe("class:PII");
    expect(parseFilter("class:~Customer  Master")).toBe("class:~customer  master");
    expect(parseFilter("system:CRM")).toBe("system:crm");
    expect(parseFilter("status:mapping.review")).toBe("status:mapping.review");
    expect(parseFilter("status:mapping.agreed")).toBeNull();
    expect(parseFilter("gap:nodef")).toBe("gap:nodef");
    expect(parseFilter("gap:whatever")).toBeNull();
    // slice 44 (S44-04): "Owner or steward" is a facet now, folded as System's
    expect(parseFilter("owner:Anna Nowak")).toBe("owner:anna nowak");
    expect(parseFilter("owner:")).toBeNull();
    // slice 45 (S45-03): Tag is a facet now, folded as System's
    expect(parseFilter("tag:Core")).toBe("tag:core");
    expect(parseFilter("comp:missing1")).toBe("comp:missing1");
    expect(parseFilter("flag:entry")).toBeNull();
    expect(parseFilter("nonsense")).toBeNull();
    expect(parseFilter(`system:${"x".repeat(200)}`)).toBe(`system:${"x".repeat(200)}`);
    expect(parseFilter(`system:${"x".repeat(202)}`)).toBeNull();
    expect(filtersOf(["system:CRM", "system:crm", "x"])).toEqual(["system:crm"]);
    expect(filtersOf(Array.from({ length: 30 }, (_, i) => `system:s${i}`))).toHaveLength(FILTERS_MAX);
  });

  it("round-trips through the address, repeated `f=`", () => {
    const state = stateOf({ q: "email", f: ["class:PII", "system:crm", "bad"] }, "o");
    expect(state.filters).toEqual(["class:PII", "system:crm"]);
    expect(addressOf(state)).toBe("/catalog?org=o&q=email&f=class%3APII&f=system%3Acrm");
    expect(stateOf(Object.fromEntries(new URLSearchParams(addressOf(state).split("?")[1]).entries()), "o").filters).toEqual(["system:crm"]);
  });
});

describe("the facets' matching and counts", () => {
  const answer = (q: string, tab: string, filters: string[]) => facetAnswer(values, textMatches(index, q, tab), filters);
  const count = (a: ReturnType<typeof answer>, token: string) => a.facets.flatMap((f) => f.options).find((o) => o.token === token)?.count ?? 0;

  it("any within a facet, all across facets", () => {
    const pii = answer("", "columns", ["class:PII"]);
    const piiColumns = searchCatalog(index, "", "columns", undefined, pii.keep).counts.columns!;
    const either = answer("", "columns", ["system:crm", "system:web"]);
    const crmOrWeb = searchCatalog(index, "", "columns", undefined, either.keep).counts.columns!;
    const both = answer("", "columns", ["class:PII", "system:web"]);
    const piiAndWeb = searchCatalog(index, "", "columns", undefined, both.keep).counts.columns!;
    expect(piiColumns).toBeGreaterThan(piiAndWeb);
    expect(crmOrWeb).toBeGreaterThan(piiAndWeb);
    expect(piiAndWeb).toBe(1); // web_users.email
  });

  it("a facet's counts take the other facets, the text and the kind tab, not its own", () => {
    const none = answer("", "columns", []);
    const after = answer("", "columns", ["class:PII"]);
    // System's counts follow Classification; Classification's own counts do not change when one of its values is ticked
    expect(count(after, "system:web")).toBeLessThan(count(none, "system:web"));
    expect(count(after, "class:PII")).toBe(count(none, "class:PII"));
    expect(count(answer("email", "columns", []), "system:crm")).toBeLessThan(count(none, "system:crm"));
    expect(after.facets.find((f) => f.key === "class")!.options.find((o) => o.token === "class:PII")!.selected).toBe(true);
  });

  it("the kind tabs' counts follow the filters", () => {
    const pii = answer("", ALL_TAB, ["class:PII"]);
    const counts = searchCatalog(index, "", ALL_TAB, undefined, pii.keep).counts;
    expect(counts.entities).toBe(0);
    expect(counts.columns).toBeGreaterThan(0);
    expect(counts.all).toBe(counts.columns! + counts.tables!);
  });

  it("drops a value no item in scope has, keeps one that only the other filters empty", () => {
    const a = answer("", ALL_TAB, ["system:nowhere", "class:PII", "status:mapping.draft"]);
    expect(a.filters).toEqual(["class:PII", "status:mapping.draft"]);
    expect(a.labels.map((l) => l.text)).toEqual(["Personal data (PII)", "Mappings: Draft"]);
    // nothing is both a PII column and a draft mapping: each stays ticked with its count
    expect(count(a, "status:mapping.draft")).toBe(0);
  });
});
