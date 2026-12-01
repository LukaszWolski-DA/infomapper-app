// The catalog's entries in the search (slice 42, S42-05; C6 a): a query's "#" tags, an item's tags matched whole and
// folded, the description and the tags on the last tier, examples never searched, the mark "Catalog"; on the demo with
// slice 42's four entries (Customer: Core, CRM; Customer.email: Core, Contact data; customers: CRM; CRM: Core).

import { describe, expect, it } from "vitest";
import { CATALOG_TABLES, CATALOG_TABS, workspaceCatalogItems } from "@/compose/catalog";
import { addAllDemoData } from "@/compose/seed";
import { buildSeed, SEED_IDS } from "@/data/local/seed";
import { catalogQuery, indexCatalogItem, matchTier } from "@/domain/catalog/match";
import type { CatalogItem } from "@/domain/catalog/items";
import { workspaceSnapshotOf, type StoredRows } from "@/domain/model/workspace-model";
import type { ModuleTable } from "@/domain/types";
import { catalogIndex, searchCatalog } from "@/modules/infocatalog/domain/search";

const db = buildSeed();
addAllDemoData(db as never);
const rows = db as unknown as Record<string, unknown[]>;
const snapshot = workspaceSnapshotOf<ModuleTable>(db as unknown as StoredRows, SEED_IDS.wsRetailDwh, Object.fromEntries(CATALOG_TABLES.map((t) => [t, rows[t] ?? []])) as never)!;
const items = workspaceCatalogItems(snapshot);
const index = catalogIndex(items, CATALOG_TABS, [SEED_IDS.wsRetailDwh]);
const found = (q: string) => searchCatalog(index, q).results.map((r) => `${r.item.kind}:${r.item.name}`);

describe("a query's tags (C6 a)", () => {
  it("starts a tag at each '#', running to the next one, folded; words before the first are words", () => {
    expect(catalogQuery("#Core")).toEqual({ words: [], whole: "", tags: ["core"] });
    expect(catalogQuery("#core finance")).toMatchObject({ words: [], tags: ["core finance"] });
    expect(catalogQuery("#core #Finance")).toMatchObject({ tags: ["core", "finance"] });
    expect(catalogQuery("customer #ŹRÓDŁO  danych")).toMatchObject({ words: ["customer"], tags: ["zrodlo danych"] });
    expect(catalogQuery("#")).toMatchObject({ words: [], tags: [] });
    expect(catalogQuery("plain words")).toMatchObject({ words: ["plain", "words"], tags: [] });
  });

  it("matches an item's tags whole: every tag asked, a part of a tag is not one", () => {
    const item = { name: "x", fields: { alias: [], definition: [], other: [] }, tags: ["Core finance", "KPI"] } as unknown as CatalogItem;
    const x = indexCatalogItem(item);
    expect(matchTier(x, catalogQuery("#core finance"))).toBe(5);
    expect(matchTier(x, catalogQuery("#CORE FINANCE #kpi"))).toBe(5);
    expect(matchTier(x, catalogQuery("#core"))).toBeNull();
    expect(matchTier(x, catalogQuery("#core finance #other"))).toBeNull();
    expect(matchTier(x, catalogQuery("x #kpi"))).toBe(1);
    expect(matchTier(x, catalogQuery("y #kpi"))).toBeNull();
  });
});

describe("the demo's entries in the search (S42-05)", () => {
  it("'#Core' finds the three items tagged Core and nothing else, in any letter case", () => {
    expect(found("#Core").sort()).toEqual(["attribute:email", "entity:Customer", "source_system:CRM"]);
    expect(found("#core").sort()).toEqual(found("#Core").sort());
    expect(found("#contact data")).toEqual(["attribute:email"]);
    expect(found("#core #Contact data")).toEqual(["attribute:email"]);
    expect(found("#Core data")).toEqual([]);
  });

  it("finds a word of a description on the last tier, below an item with it in its name", () => {
    // "loyalty" is only in Customer's and CRM's catalog descriptions
    const loyalty = searchCatalog(index, "loyalty").results;
    expect(loyalty.map((r) => [r.item.name, r.tier])).toEqual([
      ["Customer", 5],
      ["CRM", 5],
    ]);
    // "crm": the system by its name first, Customer by its description (and tag) on the last tier, after it
    const crm = searchCatalog(index, "crm").results.map((r) => `${r.item.kind}:${r.item.name}:${r.tier}`);
    expect(crm[0]).toBe("source_system:CRM:1");
    expect(crm.indexOf("entity:Customer:5")).toBeGreaterThan(0);
    // "warehouse" is in the customers table's description
    const warehouse = searchCatalog(index, "warehouse").results.map((r) => `${r.item.kind}:${r.item.name}`);
    expect(warehouse).toContain("source_table:customers");
  });

  it("never searches examples; marks an item with an entry 'Catalog' and gives its tags", () => {
    const email = items.find((i) => i.kind === "attribute" && i.name === "email")!;
    const example = ((rows.catalog_entry as { examples: { value: string }[]; attribute_id: string | null }[]).find((e) => e.attribute_id === email.id)!).examples[0]!.value;
    expect(found(example.split("@")[0]!)).not.toContain("attribute:email");
    expect(email.marks).toContainEqual({ t: "catalog" });
    expect(email.tags).toEqual(["Core", "Contact data"]);
    expect(items.find((i) => i.kind === "attribute" && i.name === "segment_code")!.marks).not.toContainEqual({ t: "catalog" });
  });
});
