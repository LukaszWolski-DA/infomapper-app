// Conditions across layers and the query line (slice 40, step 5, S40-04; C1, C6, C7, § 2.6, § 6) on the demo: the tokens
// in the address, what each kind has in each layer, "has no requirement(kind = Data quality rule)" with personal data
// (acceptance § 10's expected answers), a condition on a kind it cannot apply to, values dropped, and the query line.

import { describe, expect, it } from "vitest";
import { CATALOG_TABLES, catalogLineage, workspaceCatalogItems } from "@/compose/catalog";
import { addSeedDemoData } from "@/compose/seed";
import { buildSeed, SEED_IDS } from "@/data/local/seed";
import type { DevDb } from "@/data/local/schema";
import { workspaceSnapshotOf, type StoredRows, type WorkspaceSnapshot } from "@/domain/model/workspace-model";
import type { ModuleTable } from "@/domain/types";
import { addressOf, stateOf } from "@/modules/infocatalog/domain/address";
import {
  conditionHolds,
  conditionLabel,
  conditionsOf,
  CONDITIONS_MAX,
  conditionToken,
  keptConditions,
  parseCondition,
  queryLine,
  workspaceItemLayers,
  type ConditionOptions,
} from "@/modules/infocatalog/domain/conditions";
import { itemKey } from "@/modules/infocatalog/domain/facets";

const AT = "2026-11-28T10:00:00.000Z";
const snapshotOf = (db: DevDb, ws: string): WorkspaceSnapshot<ModuleTable> => {
  const rows = db as unknown as Record<string, unknown[]>;
  return workspaceSnapshotOf<ModuleTable>(db as unknown as StoredRows, ws, Object.fromEntries(CATALOG_TABLES.map((t) => [t, rows[t] ?? []])) as never)!;
};
const db = buildSeed(new Date(AT));
addSeedDemoData(db, AT);
const retail = snapshotOf(db, SEED_IDS.wsRetailDwh);
const items = workspaceCatalogItems(retail);
const lineage = catalogLineage(retail);
const options: ConditionOptions = new Map();
const layers = workspaceItemLayers(retail, items, { index: lineage.index, lookup: lineage.requirements.lookup, target: lineage.target }, options);
/** The items of a kind that every condition keeps, by name. */
const kept = (kind: string, ...tokens: string[]) => {
  const cs = tokens.map((t) => parseCondition(t)!);
  return items.filter((i) => i.kind === kind && cs.every((c) => conditionHolds(layers.get(itemKey(i)), c))).map((i) => i.name);
};

describe("the tokens in an address (C7)", () => {
  it("keeps well-formed conditions, normalised; drops the rest", () => {
    expect(conditionToken(parseCondition("no.requirement.kind:dq_rule")!)).toBe("no.requirement.kind:dq_rule");
    expect(conditionToken(parseCondition("has.mapping.system:CRM|Web")!)).toBe("has.mapping.system:crm|web");
    expect(conditionToken(parseCondition("has.pii")!)).toBe("has.pii");
    expect(parseCondition("has.pii.kind:x")).toBeNull();
    expect(parseCondition("no.requirement.kind:nonsense")).toBeNull();
    expect(conditionToken(parseCondition("no.requirement.kind:nonsense|dq_rule")!)).toBe("no.requirement.kind:dq_rule");
    expect(parseCondition("maybe.mapping")).toBeNull();
    expect(parseCondition("has.owner")).toBeNull();
    expect(conditionsOf(["has.pii", "has.pii", "x"])).toEqual(["has.pii"]);
    expect(conditionsOf(Array.from({ length: 20 }, (_, i) => `has.mapping.system:s${i}`))).toHaveLength(CONDITIONS_MAX);
  });

  it("round-trips through the address, repeated `c=`, after the facets", () => {
    const state = stateOf({ f: "class:PII", c: ["has.pii", "no.requirement.kind:dq_rule"] }, "o");
    expect(state.conditions).toEqual(["has.pii", "no.requirement.kind:dq_rule"]);
    expect(addressOf(state)).toBe("/catalog?org=o&f=class%3APII&c=has.pii&c=no.requirement.kind%3Adq_rule");
  });
});

describe("has no requirement(kind = Data quality rule) with personal data (§ 10)", () => {
  it("attributes: Customer.first_name, last_name, birth_date and Customer Address.street; Customer.email has REQ-103", () => {
    expect(kept("attribute", "has.pii", "no.requirement.kind:dq_rule").sort()).toEqual(["birth_date", "first_name", "last_name", "street"]);
  });

  it("source columns: fname, lname, dob and street_line1; email_addr and web_users.email reach REQ-103 (C1)", () => {
    expect(kept("source_column", "has.pii", "no.requirement.kind:dq_rule").sort()).toEqual(["dob", "fname", "lname", "street_line1"]);
  });

  it("an entity: Customer has personal data and a DQ rule through its attributes", () => {
    expect(kept("entity", "has.pii", "has.requirement.kind:dq_rule")).toEqual(["Customer"]);
    expect(kept("entity", "has.pii", "no.requirement.kind:dq_rule")).toEqual(["Customer Address"]);
  });
});

describe("each layer", () => {
  it("a mapping by its source system or status; an entity through its attributes, a column its own", () => {
    expect(kept("attribute", "has.mapping.system:web")).toEqual(["email"]);
    expect(kept("entity", "has.mapping.system:web")).toEqual(["Customer"]);
    expect(kept("source_column", "has.mapping.status:draft").sort()).toEqual(["email", "item_code", "ord_status"]);
    expect(kept("entity", "no.mapping")).toEqual(expect.arrayContaining(["Product", "Country"]));
    expect(kept("entity", "no.mapping")).not.toContain("Customer");
  });

  it("a requirement by its scope (C1): a column through the attribute it feeds", () => {
    expect(kept("source_column", "has.requirement.name:req-102").sort()).toEqual(["email", "email_addr", "fname", "lname"]);
    expect(kept("attribute", "has.requirement.priority:should")).toEqual(["email"]);
  });

  it("a relationship by its other entity", () => {
    expect(kept("entity", "has.relationship.other:sales order").sort()).toEqual(["Customer", "Order Line"]);
    expect(kept("attribute", "has.relationship.other:country")).toEqual(expect.arrayContaining(["street", "city"]));
  });

  it("a definition only on C6's kinds", () => {
    expect(kept("entity", "no.definition")).toEqual(expect.arrayContaining(["Product", "Country"]));
    expect(kept("source_column", "no.definition")).toEqual([]);
    expect(kept("source_column", "has.definition")).toEqual([]);
  });

  it("drops a kind a condition cannot apply to, under has and has no alike (§ 2.6)", () => {
    for (const kind of ["classification", "stereotype", "requirement"]) {
      expect(kept(kind, "no.requirement")).toEqual([]);
      expect(kept(kind, "has.requirement")).toEqual([]);
    }
    expect(kept("requirement", "no.mapping")).toEqual([]);
    expect(kept("source_column", "no.relationship")).toEqual([]);
  });
});

describe("values no item in scope has, the label and the query line", () => {
  it("drops a named value the scope does not have, and a condition whose every value went", () => {
    const cs = keptConditions(["has.mapping.system:crm|nowhere", "has.relationship.other:nobody", "no.pii"], options);
    expect(cs.map(conditionToken)).toEqual(["has.mapping.system:crm", "no.pii"]);
  });

  it("says a condition as its chip and the line", () => {
    const c = parseCondition("no.requirement.kind:dq_rule|business_rule")!;
    expect(conditionLabel(c, options)).toBe("Has no requirement or rule: kind Data quality rule, Business rule");
    expect(conditionLabel(parseCondition("has.mapping.system:crm")!, options)).toBe("Has mapping: source system CRM");
    expect(
      queryLine({
        kind: "attribute",
        q: "",
        workspace: null,
        facets: [{ token: "system:crm", text: "CRM", facet: "system" }],
        conditions: [parseCondition("has.pii")!, parseCondition("no.requirement.kind:dq_rule")!],
        options,
      }),
    ).toBe('kind = attribute AND system = CRM AND has personal data AND has no requirement(kind = "Data quality rule")');
    expect(queryLine({ kind: null, q: "", workspace: "Retail Co – DWH", facets: [{ token: "gap:nodef", text: "No definition", facet: "gap" }, { token: "class:PII", text: "Personal data (PII)", facet: "class" }], conditions: [], options })).toBe(
      'workspace = "Retail Co – DWH" AND class = "Personal data (PII)" AND has no definition',
    );
  });
});
