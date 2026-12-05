// Slice 46 (D1, A1, A2): aliases in the data dictionary, on the demo ("Retail Co – DWH" with the star, InfoCube on): the
// entity field "Alias: …" on a line under the heading, the attribute column "Alias" after Attribute, left out of an
// entity's table when none of its attributes has an alias; in the three layouts, for logical and dimensional entities, in
// English, Polish and German; off in a recipe stored before (no marker); on in "Data dictionary for the business"; the
// hints when nothing in the document has an alias.

import { describe, expect, it } from "vitest";
import { DOCUMENT_SECTION_TYPES, DOCUMENT_TABLES, documentStateFor } from "@/compose/documents";
import { addFullDemoData } from "@/compose/seed";
import { buildSeed, SEED_IDS } from "@/data/local/seed";
import type { DevDb } from "@/data/local/schema";
import type { DocNode, DocRuns } from "@/domain/document/content";
import { workspaceSnapshotOf, type StoredRows } from "@/domain/model/workspace-model";
import type { DocLanguage, ModuleTable } from "@/domain/types";
import { buildDocument, type DocumentTree } from "@/modules/infodocumenter/domain/document";
import { HINT_TEXTS, sectionHints } from "@/modules/infodocumenter/domain/hints";
import { PRESETS } from "@/modules/infodocumenter/domain/presets";
import { sectionScopeOf } from "@/modules/infodocumenter/domain/scope";
import { DICTIONARY_COLUMNS, DICTIONARY_DEFAULTS, DICTIONARY_ENTITY_FIELDS, dictionaryOptions } from "@/modules/infodocumenter/domain/sections";
import { defaultStyle } from "@/modules/infodocumenter/domain/style";

const WS = SEED_IDS.wsRetailDwh;
let n = 0;
const sid = () => `00000000-0000-7000-8000-${String(++n).padStart(12, "0")}`;

const live = <T extends { workspace_id: string; deleted_at: string | null }>(rows: T[]) => rows.filter((r) => r.workspace_id === WS && !r.deleted_at);
const entityNamed = (db: DevDb, name: string) => live(db.entity).find((e) => e.name === name)!;
const attributeNamed = (db: DevDb, entity: string, name: string) => live(db.attribute).find((a) => a.entity_id === entityNamed(db, entity).id && a.name === name)!;

/** The demo with aliases on Customer and Customer.email, and on Dim Customer and one of its attributes. */
function demo({ aliases = true }: { aliases?: boolean } = {}): DevDb {
  const db = buildSeed();
  addFullDemoData(db);
  if (aliases) {
    entityNamed(db, "Customer").alias = "Kunde";
    attributeNamed(db, "Customer", "email").alias = "E-Mail";
    const dim = entityNamed(db, "Dim Customer");
    dim.alias = "Kundendimension";
    live(db.attribute).find((a) => a.entity_id === dim.id)!.alias = "  Schlüssel  ";
  }
  return db;
}
const snapshotOf = (db: DevDb) =>
  workspaceSnapshotOf<ModuleTable>(db as unknown as StoredRows, WS, Object.fromEntries(DOCUMENT_TABLES.map((t) => [t, (db as unknown as Record<string, unknown[]>)[t] ?? []])) as never)!;

function dictionary(options: Record<string, unknown>, { db = demo(), language = null }: { db?: DevDb; language?: DocLanguage | null } = {}): readonly DocNode[] {
  const tree: DocumentTree = buildDocument({
    definition: {
      name: "D",
      author_id: SEED_IDS.userLukasz,
      scope: { projects: [], concepts: [], logical: true, dimensional: true, mappings: "all" },
      cover: { title: null, subtitle: null, version: null, status: null, preparedBy: null },
      style: defaultStyle({ language }),
      sections: [{ id: sid(), type: "dict", on: true, heading: null, newPage: true, options: { ...DICTIONARY_DEFAULTS, ...options } }],
    },
    state: documentStateFor(snapshotOf(db)),
    types: DOCUMENT_SECTION_TYPES,
    date: "2026-12-05",
  });
  return tree.sections[0]!.nodes;
}

const words = (runs: DocRuns | undefined) => (runs ?? []).map((r) => r.text).join("");
/** An entity's block (its group) by its heading. */
function block(nodes: readonly DocNode[], heading: string): readonly DocNode[] {
  for (const x of nodes) {
    if (x.kind !== "group") continue;
    if (x.nodes.some((y) => y.kind === "heading" && y.text === heading)) return x.nodes;
    const inner = block(x.nodes, heading);
    if (inner.length) return inner;
  }
  return [];
}
const metaLines = (nodes: readonly DocNode[]) => nodes.flatMap((x) => (x.kind === "meta" ? [x.parts.map(words).join(" · ")] : []));
const tableOf = (nodes: readonly DocNode[]) => nodes.find((x) => x.kind === "table") as Extract<DocNode, { kind: "table" }> | undefined;

describe("D1: the options", () => {
  it("Alias is the first entity field and the column after Attribute; neither is a default", () => {
    expect(DICTIONARY_ENTITY_FIELDS[0]).toBe("alias");
    expect(DICTIONARY_COLUMNS.slice(0, 2)).toEqual(["attribute", "alias"]);
    expect(DICTIONARY_DEFAULTS.entity).not.toContain("alias");
    expect(DICTIONARY_DEFAULTS.columns).not.toContain("alias");
  });
  it("a recipe stored before reads with Alias off, no marker (D-81's rule for an option added later)", () => {
    const stored = { entity: ["stereotype", "definition"], columns: ["attribute", "type"], layout: "below" };
    const o = dictionaryOptions.parse(stored);
    expect(o.entity).toEqual(["stereotype", "definition"]);
    expect(o.columns).toEqual(["attribute", "type"]);
  });
  it("chosen in any order, Alias is kept in the list's order", () => {
    expect(dictionaryOptions.parse({ entity: ["definition", "alias"], columns: ["type", "alias", "attribute"] })).toMatchObject({ entity: ["alias", "definition"], columns: ["attribute", "alias", "type"] });
  });
  it("on, both, in “Data dictionary for the business”; in no other preset", () => {
    const dict = (code: string) =>
      PRESETS.find((p) => p.code === code)!.sections.flatMap((s) => ("type" in s && s.type === "dict" ? [s.options as { entity?: string[]; columns?: string[] } | undefined] : []))[0];
    expect(dict("dictionary")?.entity).toContain("alias");
    expect(dict("dictionary")?.columns).toContain("alias");
    for (const p of PRESETS.filter((x) => x.code !== "dictionary")) {
      const o = dict(p.code);
      expect(o?.entity ?? [], p.code).not.toContain("alias");
      expect(o?.columns ?? [], p.code).not.toContain("alias");
    }
  });
});

describe("D1: the entity field (A1)", () => {
  it("“Alias: …” on a line of its own right under the heading, before the stereotype line", () => {
    const nodes = block(dictionary({ entity: ["alias", "stereotype", "definition"] }), "Customer");
    expect(nodes[0]).toMatchObject({ kind: "heading", text: "Customer" });
    expect(nodes[1]).toMatchObject({ kind: "meta" });
    expect(metaLines(nodes)).toEqual(["Alias: Kunde", "Object"]);
  });
  it("nothing for an entity without an alias, and nothing while the field is off", () => {
    expect(metaLines(block(dictionary({ entity: ["alias"] }), "Sales Order"))).toEqual([]);
    expect(metaLines(block(dictionary({ entity: ["stereotype"] }), "Customer"))).toEqual(["Object"]);
  });
  it("a dimensional entity's alias, trimmed, in the document's language", () => {
    expect(metaLines(block(dictionary({ entity: ["alias"] }), "Dim Customer"))).toEqual(["Alias: Kundendimension"]);
    expect(metaLines(block(dictionary({ entity: ["alias"] }, { language: "pl" }), "Customer"))).toEqual(["Alias: Kunde"]);
    expect(metaLines(block(dictionary({ entity: ["alias"] }, { language: "de" }), "Customer"))).toEqual(["Alias: Kunde"]);
  });
});

describe("D1: the attribute column (A2)", () => {
  it("after Attribute, with each attribute's alias and an empty cell without one", () => {
    const table = tableOf(block(dictionary({ columns: ["attribute", "alias", "type"] }), "Customer"))!;
    expect(table.columns.map((c) => c.label)).toEqual(["Attribute", "Alias", "Type"]);
    const rows = table.rows.map((r) => [words(r.cells[0]), words(r.cells[1])]);
    expect(rows).toContainEqual(["email", "E-Mail"]);
    expect(rows.filter(([, alias]) => alias === "").length).toBe(rows.length - 1);
  });
  it("left out of the table of an entity none of whose attributes has an alias", () => {
    const table = tableOf(block(dictionary({ columns: ["attribute", "alias", "type"] }), "Sales Order"))!;
    expect(table.columns.map((c) => c.key)).toEqual(["attribute", "type"]);
  });
  it("as a column layout: the widths shared again without it", () => {
    const withAlias = tableOf(block(dictionary({ columns: ["attribute", "alias", "type", "definition"], layout: "column" }), "Customer"))!;
    const without = tableOf(block(dictionary({ columns: ["attribute", "alias", "type", "definition"], layout: "column" }), "Sales Order"))!;
    const sum = (t: typeof withAlias) => t.columns.reduce((s, c) => s + (c.width ?? 0), 0);
    expect(withAlias.columns.map((c) => c.key)).toEqual(["attribute", "alias", "type", "definition"]);
    expect(without.columns.map((c) => c.key)).toEqual(["attribute", "type", "definition"]);
    expect(Math.round(sum(withAlias))).toBe(100);
    expect(Math.round(sum(without))).toBe(100);
  });
  it("as cards: a labelled line “Alias”, only on an attribute with one", () => {
    const cards = block(dictionary({ columns: ["attribute", "alias", "type"], layout: "cards" }), "Customer").find((x) => x.kind === "cards") as Extract<DocNode, { kind: "cards" }>;
    const email = cards.cards.find((c) => words(c.title) === "email")!;
    expect(email.lines?.map((l) => [l.label, words(l.runs)])).toEqual([["Alias", "E-Mail"]]);
    expect(cards.cards.filter((c) => c.lines?.some((l) => l.label === "Alias")).length).toBe(1);
  });
  it("a dimensional entity's attribute alias, trimmed", () => {
    const table = tableOf(block(dictionary({ columns: ["attribute", "alias"] }), "Dim Customer"))!;
    expect(table.rows.map((r) => words(r.cells[1]))).toContain("Schlüssel");
  });
  it("without any alias the dictionary is the same tree as with the option off", () => {
    const db = demo({ aliases: false });
    const on = dictionary({ entity: ["alias", "stereotype"], columns: ["attribute", "alias", "type"] }, { db });
    const off = dictionary({ entity: ["stereotype"], columns: ["attribute", "type"] }, { db });
    expect(JSON.stringify(on)).toBe(JSON.stringify(off));
  });
});

describe("D1: the hints", () => {
  const hints = (options: Record<string, unknown>, db: DevDb) => {
    const snapshot = snapshotOf(db);
    const scope = sectionScopeOf({ projects: [], concepts: [], logical: true, dimensional: true, mappings: "all" }, snapshot);
    return sectionHints(documentStateFor(snapshot), scope, "dict", options);
  };
  it("ticked while no entity, or no attribute, has an alias: a hint under each list", () => {
    expect(hints({ entity: ["alias"], columns: ["attribute", "alias"] }, demo({ aliases: false }))).toEqual({ entity: HINT_TEXTS.noEntityAlias, columns: HINT_TEXTS.noAttributeAlias });
    expect(HINT_TEXTS.noEntityAlias).toBe("No entity in this document has an alias.");
    expect(HINT_TEXTS.noAttributeAlias).toBe("No attribute in this document has an alias.");
  });
  it("none when one has an alias, or while Alias is not ticked", () => {
    expect(hints({ entity: ["alias"], columns: ["attribute", "alias"] }, demo())).toEqual({});
    expect(hints({ entity: ["stereotype"], columns: ["attribute"] }, demo({ aliases: false }))).toEqual({});
  });
});
