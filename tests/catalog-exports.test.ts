// InfoCatalog's exports (slice 41, step 4, S41-03, S41-04; acceptance § 9, corrections 3 and 11): an item as Markdown,
// the results and the lineage table as Markdown and CSV, over the demo and over made-up texts that Markdown would read
// as markup (|, backticks, line breaks, long names, Polish letters).

import { describe, expect, it } from "vitest";
import { CATALOG_TABLES, catalogLineage, workspaceCatalogItems } from "@/compose/catalog";
import { addSeedDemoData } from "@/compose/seed";
import { buildSeed, SEED_IDS } from "@/data/local/seed";
import { coreCatalogDetails, type CatalogDetails } from "@/domain/catalog/details";
import { workspaceSnapshotOf, type StoredRows } from "@/domain/model/workspace-model";
import type { ModuleTable } from "@/domain/types";
import { BOM } from "@/modules/infocatalog/domain/csv";
import type { CatalogBoxView } from "@/modules/infocatalog/domain/entry-view";
import { GENERATOR, itemMarkdown, NO_DEFINITION, resultsCsv, resultsMarkdown, tableCsv, tableMarkdown, type ResultRow, type TableExportInput } from "@/modules/infocatalog/domain/exports";
import { lineageTableRows, PICKABLE, QUICK_PICKS, type TableRows } from "@/modules/infocatalog/domain/lineage-table";

const AT = "2026-11-28T10:00:00.000Z";
const GENERATED = "2026-11-29T21:05+01:00";
const db = buildSeed(new Date(AT));
addSeedDemoData(db, AT);
const rows = db as unknown as Record<string, unknown[]>;
const snapshot = workspaceSnapshotOf<ModuleTable>(db as unknown as StoredRows, SEED_IDS.wsRetailDwh, Object.fromEntries(CATALOG_TABLES.map((t) => [t, rows[t] ?? []])) as never)!;
const l = catalogLineage(snapshot);
const ws = { snapshot, index: l.index, requirements: l.requirements, target: l.target, ref: l.ref };
const table = (columns: readonly string[], show: TableExportInput["show"] = []): TableRows =>
  lineageTableRows({ workspaces: [ws], start: { kind: "scope" }, columns: columns as never, show, gapsOnly: false, relatedTo: null, filter: "", sort: null });
const tableInput = (t: TableRows, o: Partial<TableExportInput> = {}): TableExportInput => ({
  rows: t,
  show: [],
  startFrom: "Everything in the scope",
  fileStem: "all",
  scope: "Workspace: Retail Co – DWH",
  relatedTo: null,
  rowFilter: "",
  gapsOnly: false,
  organization: "InfoMate",
  generated: GENERATED,
  ...o,
});
/** Slice 42: an item without a catalog entry (what every earlier case exports). */
const NO_ENTRY: CatalogBoxView = { kind: "entry", writable: false, personalData: false, organization: "InfoMate", entry: null };
const frontOf = (text: string) => text.split("\n---\n")[0]!.replace(/^---\n/, "");

describe("an item as Markdown (S41-03)", () => {
  const details: CatalogDetails = {
    facts: [
      { label: "Data type", text: "string(80)", mono: true },
      { label: "Classifications", text: "Personal data, Business key" },
      { label: "Last import", text: "CRM", time: "2026-11-20T08:30:00.000Z" },
      { label: "Entity", links: [{ ref: { kind: "entity", id: "x" }, name: "Customer" }] },
    ],
    texts: [
      { title: "Definition", text: "The e-mail | the customer gives.\n# not a heading" },
      { title: "Rule", text: "lower(`email`)", mono: true },
    ],
    groups: [],
  };
  const lineage = { layers: [{ key: "columns", title: "Source columns", count: 14, chips: Array.from({ length: 14 }, (_, i) => ({ key: `c${i}`, label: `customers.col_${i}`, look: "physical" as const, ref: null })), more: 0 }] };
  const impact = { layers: [{ key: "fed", title: "Attributes fed", count: 3, chips: [], more: 0 }], total: 3 };
  const md = itemMarkdown({ name: "Źródło | e-mail", kindLabel: "Attribute", path: "Customer", workspace: "Retail Co – DWH", organization: "InfoMate", details, lineage, impact, catalog: NO_ENTRY, generated: GENERATED, timeText: () => "2026-11-20 09:30" });

  it("writes the front matter, the name, the line under it and the definition from InfoMapper", () => {
    expect(frontOf(md.text)).toBe(
      ['object: "Źródło | e-mail"', 'kind: "Attribute"', 'workspace: "Retail Co – DWH"', 'organization: "InfoMate"', 'source: "InfoCatalog"', `generated: "${GENERATED}"`, `generator: "${GENERATOR}"`].join("\n"),
    );
    expect(md.text).toContain("# Źródło \\| e-mail\n\nAttribute · Customer · Personal data, Business key");
    expect(md.text).toContain("## Definition\n\n*From InfoMapper.*\n\nThe e-mail \\| the customer gives.\n\\# not a heading");
    expect(md.file).toBe("zrodlo-e-mail.md");
    expect(md.type).toBe("text/markdown;charset=utf-8");
  });

  it("lists the characteristics, every Lineage item and Impact as counts", () => {
    expect(md.text).toContain("- **Data type:** `string(80)`");
    expect(md.text).toContain("- **Last import:** CRM, 2026-11-20 09:30");
    expect(md.text).toContain("- **Entity:** Customer");
    expect(md.text).toContain("- **Rule:** ``lower(`email`)``");
    expect(md.text).toContain("## Lineage\n\nFrom the source table to the requirement.\n\n- **Source columns:** `customers.col_0`");
    expect(md.text).toContain("`customers.col_13`");
    expect(md.text).toContain("## Impact\n\nWhat depends on it.\n\n- **Attributes fed:** 3");
    expect(md.text.endsWith("\n")).toBe(true);
    expect(md.lines).toBe(md.text.split("\n").length);
  });

  it("says when there is no definition, no lineage and nothing depending; a mapping has no Definition", () => {
    const empty = itemMarkdown({ name: "X", kindLabel: "Entity", path: "", workspace: "W", organization: "O", details: { facts: [], texts: [], groups: [] }, lineage: { layers: [] }, impact: { layers: [], total: 0 }, catalog: NO_ENTRY, generated: GENERATED, timeText: (x) => x });
    expect(empty.text).toContain(`*From InfoMapper.*\n\n${NO_DEFINITION}`);
    expect(empty.text).toContain("Nothing feeds or uses it yet.");
    expect(empty.text).toContain("Nothing depends on it yet.");
    expect(empty.text).not.toContain("## Characteristics");
    const mapping = itemMarkdown({ name: "m", kindLabel: "Mapping", path: "", workspace: "W", organization: "O", details: { facts: [], texts: [], groups: [] }, lineage: null, impact: null, catalog: NO_ENTRY, generated: GENERATED, timeText: (x) => x });
    expect(mapping.text).not.toContain("## Definition");
    expect(mapping.text).not.toContain("## Lineage");
  });

  it("slice 42: a source system without a description writes the italic line, as every other kind", () => {
    const crm = snapshot.model.sourceSystems.find((x) => x.name === "CRM")!;
    expect(crm.description).toBeNull();
    const items = new Map(workspaceCatalogItems(snapshot).map((i) => [`${i.kind}:${i.id}`, i]));
    const item = items.get(`source_system:${crm.id}`)!;
    const details = coreCatalogDetails(snapshot, item, { item: (kind, id) => items.get(`${kind}:${id}`), lastImports: {} })!;
    const md = itemMarkdown({ name: item.name, kindLabel: item.kindLabel, path: item.path, workspace: "Retail Co – DWH", organization: "InfoMate", details, lineage: { layers: [] }, impact: { layers: [], total: 0 }, catalog: NO_ENTRY, generated: GENERATED, timeText: (x) => x });
    expect(md.text).toContain(`## Definition\n\n*From InfoMapper.*\n\n${NO_DEFINITION}\n`);
    expect(md.text).not.toContain("\nNo definition in the model yet.");
    // with a description, the description
    const described = { ...details, texts: [{ title: "Definition", text: "Customers and contacts." }] };
    expect(itemMarkdown({ name: "CRM", kindLabel: "Source system", path: "", workspace: "W", organization: "O", details: described, lineage: null, impact: null, catalog: NO_ENTRY, generated: GENERATED, timeText: (x) => x }).text).toContain("*From InfoMapper.*\n\nCustomers and contacts.");
  });
});

describe("an item's Catalog section (slice 42, S42-05)", () => {
  const base = { name: "email", kindLabel: "Attribute", path: "Customer", workspace: "W", organization: "InfoMate", details: { facts: [], texts: [], groups: [] }, lineage: null, impact: { layers: [], total: 0 }, generated: GENERATED, timeText: (x: string) => `at ${x.slice(0, 10)}` };
  const entry = {
    version: 2,
    description: "Line one | two\n# not a heading",
    examples: [
      { value: "a`b", note: "the note", madeUp: true },
      { value: "REAL", note: null, madeUp: false },
    ],
    tags: ["Core", "Contact data"],
    changedBy: "Anna Nowak",
    changedAt: "2026-12-01T10:00:00.000Z",
  };
  const box = (over: Partial<Extract<CatalogBoxView, { kind: "entry" }>> = {}): CatalogBoxView => ({ ...(NO_ENTRY as Extract<CatalogBoxView, { kind: "entry" }>), entry, ...over });

  it("comes after Impact: who and when, the description escaped, the tags, the examples", () => {
    const md = itemMarkdown({ ...base, catalog: box() }).text;
    expect(md.indexOf("## Catalog")).toBeGreaterThan(md.indexOf("## Impact"));
    expect(md).toContain(
      [
        "## Catalog",
        "",
        "*Written in InfoCatalog by Anna Nowak, at 2026-12-01.*",
        "",
        "Line one \\| two\\",
        "\\# not a heading",
        "",
        "Tags: #Core, #Contact data",
        "",
        "- ``a`b`` — the note — Made up",
        "- `REAL` — Real value",
        "",
      ].join("\n"),
    );
  });

  it("on a personal-data item only the examples' number; without an entry the italic line; a dimensional mapping's own words", () => {
    const pii = itemMarkdown({ ...base, catalog: box({ personalData: true }) }).text;
    expect(pii).toContain("Tags: #Core, #Contact data\n\n2 examples, hidden (personal data).\n");
    expect(pii).not.toContain("REAL");
    expect(itemMarkdown({ ...base, catalog: NO_ENTRY }).text).toContain("## Catalog\n\n_No catalog entry yet._\n");
    expect(itemMarkdown({ ...base, catalog: { kind: "none" } }).text).toContain("## Catalog\n\nCatalog entries for dimensional mappings come later.\n");
  });

  it("keeps the description's lines apart with hard line breaks; an empty line stays a paragraph break (step 7's note 1)", () => {
    const description = "First line  \nsecond line ends C:\\\nthird line\n\nA new paragraph\n   \nlast one";
    const md = itemMarkdown({ ...base, catalog: box({ entry: { ...entry, description, examples: [], tags: [] } }) }).text;
    expect(md).toContain(
      [
        "*Written in InfoCatalog by Anna Nowak, at 2026-12-01.*",
        "",
        // each line followed by another ends with a backslash, its trailing blanks gone; a text's own backslash is escaped
        "First line\\",
        "second line ends C:\\\\\\",
        "third line",
        "",
        "A new paragraph",
        "",
        "last one",
        "",
      ].join("\n"),
    );
    // a one-line description takes no break
    expect(itemMarkdown({ ...base, catalog: box({ entry: { ...entry, description: "One line.", examples: [], tags: [] } }) }).text).toContain("2026-12-01.*\n\nOne line.\n");
  });
});

describe("the results as Markdown and CSV (S41-03, S41-04)", () => {
  const result: ResultRow = { kind: "Attribute", item: "e|mail `x`", workspace: "Retail Co – DWH", details: "Customer · string", definition: "Line one\nline two", classifications: "Personal data", tags: "#Core, #Contact data", owner: "Finance team", steward: "" };
  const input = { q: "e-mail", scope: "Whole organization: InfoMate", kind: "All", filter: 'kind = attribute AND has personal data', organization: "InfoMate", rows: [result, { ...result, item: "=cmd", definition: "" }], generated: GENERATED };

  it("writes the search in the front matter, a heading, the count and one row per result", () => {
    const md = resultsMarkdown(input);
    expect(frontOf(md.text)).toContain('query: "e-mail"\nscope: "Whole organization: InfoMate"\nkind: "All"\nfilter: "kind = attribute AND has personal data"\nresults: "2"');
    expect(md.text).toContain("# InfoCatalog: “e-mail”\n\n2 results.\n\n| Kind | Item | Workspace | Details | Definition | Classifications | Tags | Owner | Data steward |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- |");
    // a code span that ends with a backtick is padded with a space (CommonMark), its | escaped in the table; slice 45
    // (S45-04): the tags, the owner and the steward after the classifications, empty when not set
    expect(md.text).toContain("| Attribute | `` e\\|mail `x` `` | Retail Co – DWH | Customer · string | Line one line two | Personal data | #Core, #Contact data | Finance team | |");
    expect(md.file).toBe("infocatalog-e-mail.md");
    expect(resultsMarkdown({ ...input, q: "", kind: "Attributes", filter: "" }).text).toContain('filter: "none"');
    expect(resultsMarkdown({ ...input, q: "", kind: "Attributes" }).file).toBe("infocatalog-attributes.md");
  });

  it("writes CSV with semicolons, the byte order mark, CRLF, quotes and the formula guard", () => {
    const csv = resultsCsv(input);
    expect(csv.text.startsWith(`${BOM}Kind;Item;Workspace;Details;Definition;Classifications;Tags;Owner;Data steward\r\n`)).toBe(true);
    expect(csv.text).toContain('Attribute;e|mail `x`;Retail Co – DWH;Customer · string;"Line one\nline two";Personal data;#Core, #Contact data;Finance team;\r\n');
    expect(csv.text).toContain("Attribute;'=cmd;");
    expect(csv.file).toBe("infocatalog-e-mail.csv");
    expect(csv.lines).toBe(3);
  });
});

describe("the lineage table as Markdown and CSV (S41-03, S41-04)", () => {
  it("writes every row, its settings in the front matter, gaps as – and a whole entity's source cells empty", () => {
    const t = table(QUICK_PICKS[2]!.columns);
    const md = tableMarkdown(tableInput(t, { rowFilter: " a ", gapsOnly: true, relatedTo: "Customer" }));
    expect(frontOf(md.text)).toBe(
      [
        'view: "Lineage table"',
        'start_from: "Everything in the scope"',
        'scope: "Workspace: Retail Co – DWH"',
        'columns: "Source table, Source column, Mapping, Entity, Attribute, Requirement or rule"',
        'related_to: "Customer"',
        'row_filter: "a"',
        'only_gaps: "yes"',
        `rows: "${t.rows.length}"`,
        'organization: "InfoMate"',
        `generated: "${GENERATED}"`,
        `generator: "${GENERATOR}"`,
      ].join("\n"),
    );
    expect(md.text).toContain(`# Lineage: Everything in the scope\n\n${t.rows.length} rows, one per path over the columns below. An empty cell (–) is a gap.`);
    expect(md.text).toContain("| Source table | Source column | Mapping | Rule | Entity | Attribute | Requirement or rule | Requirement kind |");
    const body = md.text.split("\n").filter((x) => x.startsWith("|") && !x.startsWith("| Source table") && !x.startsWith("| --- "));
    expect(body).toHaveLength(t.rows.length);
    expect(body.some((x) => x.includes("| – |"))).toBe(true);
    // REQ-101's whole entity: its source cells empty, not "–"
    expect(body.find((x) => x.includes("REQ-101"))!.startsWith("| | | | |")).toBe(true);
    expect(md.file).toBe("lineage-all.md");
  });

  it("writes Show's details as columns of their own, after their column", () => {
    const t = table(PICKABLE, ["types", "status", "classes"]);
    const csv = tableCsv(tableInput(t, { show: ["types", "status", "classes"], fileStem: "Źródło" }));
    const header = csv.text.slice(1).split("\r\n")[0]!.split(";");
    expect(header).toEqual([
      "System",
      "Source table",
      "Source table classifications",
      "Source column",
      "Source column type",
      "Source column classifications",
      "Mapping",
      "Mapping status",
      "Rule",
      "Concept",
      "Entity",
      "Attribute",
      "Attribute type",
      "Attribute marks",
      "Dimensional attribute",
      "Dimensional attribute status",
      "Requirement or rule",
      "Requirement or rule status",
      "Requirement kind",
      "Relationship",
      "Cardinality",
      "Related entity",
    ]);
    expect(csv.file).toBe("lineage-zrodlo.csv");
    // every row, a gap an empty field (no "–")
    expect(csv.text.split("\r\n").length - 2).toBe(t.rows.length);
    expect(csv.text).not.toContain("–;");
    expect(csv.text.endsWith("\r\n")).toBe(true);
  });
});
