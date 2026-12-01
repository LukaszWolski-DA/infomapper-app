// The lineage table's rows (slice 41, step 2, S41-01, S41-02, S41-06; acceptance § 13): per start (an item of every
// kind, the results, everything) and column set (each quick pick, every column, InfoCube on and off); "(whole entity)"
// not a gap; a calculated attribute through its inputs (C2); a mapping of two columns (correction 2); unmapped columns
// and untraced requirements; a requirement on a table only (C3); the dimensional level (C4); "related to"; gaps, the row
// filter and the three-state sort; the first 500 with grouping; and the same answer as the drawer's Lineage (C1).

import { describe, expect, it } from "vitest";
import { CATALOG_TABLES, catalogLineage, workspaceCatalogItems } from "@/compose/catalog";
import { addSeedDemoData } from "@/compose/seed";
import { buildSeed, SEED_IDS } from "@/data/local/seed";
import type { DevDb } from "@/data/local/schema";
import type { CatalogItem } from "@/domain/catalog/items";
import { workspaceSnapshotOf, type StoredRows, type WorkspaceSnapshot } from "@/domain/model/workspace-model";
import type { ModuleTable } from "@/domain/types";
import {
  COLUMN_LABELS,
  columnsFor,
  DEFAULT_COLUMNS,
  GAP_COLUMNS,
  GAPS_TITLE,
  lineageTableRows,
  opensTable,
  PICKABLE,
  QUICK_PICKS,
  shownColumns,
  TABLE_LIMIT,
  tableRowsView,
  tableSummary,
  type PickKey,
  type TableInput,
  type TableRows,
  type TableWorkspace,
} from "@/modules/infocatalog/domain/lineage-table";

const AT = "2026-11-28T10:00:00.000Z";
const WS = SEED_IDS.wsRetailDwh;
type Row = Record<string, unknown> & { id: string; workspace_id?: string };
let n = 0;
const nid = () => `01930000-0000-7000-8000-${String(++n).padStart(12, "0")}`;

function demo(change?: (db: Record<string, Row[]>) => void): DevDb {
  const db = buildSeed(new Date(AT));
  addSeedDemoData(db, AT);
  change?.(db as unknown as Record<string, Row[]>);
  return db;
}
const snapshotOf = (db: DevDb, workspaceId: string = WS): WorkspaceSnapshot<ModuleTable> => {
  const rows = db as unknown as Record<string, unknown[]>;
  return workspaceSnapshotOf<ModuleTable>(db as unknown as StoredRows, workspaceId, Object.fromEntries(CATALOG_TABLES.map((t) => [t, rows[t] ?? []])) as never)!;
};
const workspace = (snapshot: WorkspaceSnapshot<ModuleTable>): TableWorkspace => {
  const l = catalogLineage(snapshot);
  return { snapshot, index: l.index, requirements: l.requirements, target: l.target, ref: l.ref };
};
const input = (workspaces: TableWorkspace[], o: Partial<TableInput> = {}): TableInput => ({ workspaces, start: { kind: "scope" }, columns: DEFAULT_COLUMNS, show: [], gapsOnly: false, relatedTo: null, filter: "", sort: null, ...o });
const col = (t: TableRows, key: string) => t.columns.indexOf(key as never);
const texts = (t: TableRows, key: string) => t.rows.map((r) => r.cells[col(t, key)]!.text);
const live = (db: DevDb, table: string) => (db as unknown as Record<string, Row[]>)[table]!.filter((r) => r.workspace_id === WS && r.deleted_at === null);
const named = (db: DevDb, table: string, name: string, extra: (r: Row) => boolean = () => true) => live(db, table).find((r) => r.name === name && extra(r))!;
const clone = (db: Record<string, Row[]>, table: string, from: Row, over: Record<string, unknown>) => {
  const row = { ...from, id: nid(), ...over } as Row;
  db[table]!.push(row);
  return row;
};

const base = demo();
const retail = workspace(snapshotOf(base));
const items = workspaceCatalogItems(retail.snapshot);
const item = (kind: string, name: string) => items.find((i) => i.kind === kind && i.name === name)!;
const fromItem = (w: TableWorkspace, it: CatalogItem, columns: readonly PickKey[] = columnsFor(it.kind), o: Partial<TableInput> = {}) => lineageTableRows(input([w], { start: { kind: "items", items: [it] }, columns, ...o }));

describe("the columns, the picks and the starts' layers", () => {
  it("shows the ticked columns in the fixed order, the workspace with more than one, the related entity with the relationship", () => {
    expect(shownColumns(["req", "entity", "attr"], 1, true)).toEqual(["entity", "attr", "req"]);
    expect(shownColumns(["entity", "rel"], 2, true)).toEqual(["ws", "entity", "rel", "relEnt"]);
    expect(shownColumns(["attr", "dim"], 1, false)).toEqual(["attr"]);
    expect(shownColumns([], 2, true)).toEqual([]);
    expect(COLUMN_LABELS.req).toBe("Requirement or rule");
  });

  it("ticks the kind's layers (correction 7) and the layer whose +{n} more was clicked (correction 6)", () => {
    expect(columnsFor("entity")).toEqual(["table", "col", "map", "attr", "req"]);
    expect(columnsFor("requirement")).toEqual(["col", "entity", "attr", "req"]);
    expect(columnsFor("entity", "dimensional")).toEqual(["table", "col", "map", "attr", "dim", "req"]);
    expect(columnsFor("source_column", "relationships")).toEqual(["table", "col", "map", "entity", "attr", "req", "rel"]);
    expect(columnsFor("fact")).toContain("dim");
    expect(columnsFor("classification")).toEqual([...DEFAULT_COLUMNS]);
    expect(opensTable("attributes")).toBe(true);
    expect(opensTable("canvases")).toBe(false);
    expect(opensTable("documents")).toBe(false);
  });
});

describe("everything in the scope (S41-01)", () => {
  it("gives rows for each quick pick and for every column, each set of cells once", () => {
    for (const pick of [...QUICK_PICKS.map((p) => p.columns), PICKABLE]) {
      const t = lineageTableRows(input([retail], { columns: pick }));
      expect(t.rows.length, pick.join()).toBeGreaterThan(0);
      expect(new Set(t.rows.map((r) => r.key)).size).toBe(t.rows.length);
    }
  });

  it("writes REQ-101 on Customer as (whole entity), its source cells empty but no gap", () => {
    const t = lineageTableRows(input([retail], { columns: ["table", "col", "map", "entity", "attr", "req"] }));
    const row = t.rows.find((r) => r.cells[col(t, "req")]!.text.startsWith("REQ-101"))!;
    expect(row.cells[col(t, "attr")]).toMatchObject({ text: "(whole entity)", muted: true });
    expect(row.cells[col(t, "col")]).toMatchObject({ text: "", na: true });
    expect(row.gap).toBe(false);
    // REQ-101 is never on an attribute's row (D-31: an entity link brings no attribute)
    expect(t.rows.filter((r) => r.cells[col(t, "req")]!.text.startsWith("REQ-101")).every((r) => r.cells[col(t, "attr")]!.text === "(whole entity)")).toBe(true);
  });

  it("puts the requirements that concern an attribute on its rows (C3), REQ-103 marked DQ", () => {
    const t = lineageTableRows(input([retail], { columns: ["entity", "attr", "req"] }));
    const of = (attr: string) => t.rows.filter((r) => r.cells[0]!.text === "Customer" && r.cells[1]!.text === attr).map((r) => r.cells[2]!.text.split(" ")[0]);
    expect(of("email")).toEqual(expect.arrayContaining(["REQ-102", "REQ-103", "REQ-105"]));
    expect(of("first_name")).toEqual(expect.arrayContaining(["REQ-102", "REQ-105"]));
    expect(t.rows.find((r) => r.cells[2]!.text.startsWith("REQ-103"))!.cells[2]!.dq).toBe(true);
  });

  it("gives an unmapped column a row of its own, a gap", () => {
    const t = lineageTableRows(input([retail], { columns: ["table", "col", "map", "entity", "attr"] }));
    const mapped = new Set(live(base, "mapping_input").map((m) => m.source_column_id));
    const free = live(base, "source_column").filter((c) => !mapped.has(c.id));
    expect(free.length).toBeGreaterThan(0);
    for (const c of free) {
      const row = t.rows.find((r) => r.cells[col(t, "col")]!.ref?.id === c.id)!;
      expect(row.gap).toBe(true);
      expect(row.cells[col(t, "attr")]!.text).toBe("");
    }
  });

  it("gives a requirement traced to nothing a row of its own, and one on a table only stands on that table's columns (C3)", () => {
    const db = demo((d) => {
      const r = d.requirement!.find((x) => x.workspace_id === WS && x.key === "REQ-104")!;
      clone(d, "requirement", r, { key: "REQ-901", name: "Traced to nothing" });
      const onTable = clone(d, "requirement", r, { key: "REQ-902", name: "On a table only" });
      const link = d.requirement_link!.find((x) => x.workspace_id === WS)!;
      const items = d.source_table!.find((x) => x.workspace_id === WS && x.name === "items")!;
      clone(d, "requirement_link", link, { requirement_id: onTable.id, entity_id: null, attribute_id: null, mapping_id: null, source_column_id: null, source_table_id: items.id });
    });
    const w = workspace(snapshotOf(db));
    const t = lineageTableRows(input([w], { columns: ["table", "col", "entity", "attr", "req"] }));
    const lone = t.rows.find((r) => r.cells[col(t, "req")]!.text === "REQ-901 Traced to nothing")!;
    expect(lone.cells.filter((c) => c.text).length).toBe(1);
    expect(lone.gap).toBe(true);
    const onTable = t.rows.filter((r) => r.cells[col(t, "req")]!.text === "REQ-902 On a table only");
    expect(onTable.length).toBeGreaterThan(0);
    expect(onTable.every((r) => r.cells[col(t, "table")]!.text === "items")).toBe(true);
  });

  it("takes a calculated attribute's rows through its inputs (C2), and a mapping of two columns as two rows (correction 2)", () => {
    let calcId = "";
    let qtyName = "";
    let mapId = "";
    const db = demo((d) => {
      const line = d.entity!.find((e) => e.workspace_id === WS && e.name === "Order Line")!;
      // an input with a mapping of its own
      const mapped = new Set(d.mapping!.filter((x) => x.workspace_id === WS && x.deleted_at === null).map((x) => x.attribute_id));
      const qty = d.attribute!.find((a) => a.entity_id === line.id && a.deleted_at === null && mapped.has(a.id) && !a.is_calculated)!;
      const calc = clone(d, "attribute", qty, { name: "line_total_x", sort_order: 99, is_calculated: true, calc_rule: "quantity * 2", is_primary_key: false, is_foreign_key: false });
      calcId = calc.id;
      qtyName = qty.name as string;
      const input = d.attribute_input!.find((x) => x.workspace_id === WS)!;
      clone(d, "attribute_input", input, { attribute_id: calc.id, input_attribute_id: qty.id, sort_order: 0 });
      // the first mapping reads a second column too
      const m = d.mapping_input!.find((x) => x.workspace_id === WS)!;
      mapId = m.mapping_id as string;
      const other = d.source_column!.find((c) => c.workspace_id === WS && c.id !== m.source_column_id)!;
      clone(d, "mapping_input", m, { source_column_id: other.id, sort_order: 1 });
    });
    const w = workspace(snapshotOf(db));
    const t = lineageTableRows(input([w], { columns: ["col", "map", "entity", "attr"] }));
    const calcRows = t.rows.filter((r) => r.cells[col(t, "attr")]!.ref?.id === calcId);
    expect(calcRows.length).toBeGreaterThan(0);
    for (const r of calcRows) {
      expect(r.cells[col(t, "map")]).toMatchObject({ text: "Calculation", sub: `from ${qtyName}`, title: "quantity * 2" });
      expect(r.cells[col(t, "col")]!.text).not.toBe("");
      expect(r.gap).toBe(false);
    }
    const twoColumns = t.rows.filter((r) => r.cells[col(t, "map")]!.ref?.id === mapId);
    expect(new Set(twoColumns.map((r) => r.cells[col(t, "col")]!.ref?.id)).size).toBe(2);
  });

  it("writes the dimensional attributes per feed (C4) only with InfoCube on, and REQ-210 on the logical attributes behind them", () => {
    const t = lineageTableRows(input([retail], { columns: ["entity", "attr", "dim", "req"] }));
    expect(t.infocube).toBe(true);
    expect(t.columns).toContain("dim");
    const seg = t.rows.filter((r) => r.cells[col(t, "dim")]!.text === "Dim Customer.segment_code");
    expect(seg.length).toBeGreaterThan(0);
    expect(seg.some((r) => r.cells[col(t, "attr")]!.text !== "")).toBe(true);
    expect(texts(t, "req").some((x) => x.startsWith("REQ-210"))).toBe(true);
    const off = demo((d) => {
      d.workspace!.find((x) => x.id === WS)!.infocube = false;
    });
    const tOff = lineageTableRows(input([workspace(snapshotOf(off))], { columns: ["entity", "attr", "dim", "req"] }));
    expect(tOff.infocube).toBe(false);
    expect(tOff.columns).not.toContain("dim");
  });

  it("keeps one row per path over the ticked columns: fewer columns, fewer rows", () => {
    const full = lineageTableRows(input([retail], { columns: ["table", "col", "map", "entity", "attr", "req"] }));
    const less = lineageTableRows(input([retail], { columns: ["entity"] }));
    expect(less.rows.length).toBe(live(base, "entity").filter((e) => e.model_level === "logical").length);
    expect(full.rows.length).toBeGreaterThan(less.rows.length);
  });

  it("writes a relationship with its arrow and cardinalities, the related entity beside it", () => {
    const t = lineageTableRows(input([retail], { columns: ["entity", "rel"] }));
    const places = t.rows.find((r) => r.cells[0]!.text === "Customer" && r.cells[1]!.text === "places →")!;
    expect(places.cells[2]!.text).toBe("Sales Order");
    expect(places.cells[1]!.sub).toMatch(/^\d(\.\.[1N])? : \d(\.\.[1N])?$/);
    const back = t.rows.find((r) => r.cells[0]!.text === "Sales Order" && r.cells[1]!.text === "← places")!;
    expect(back.cells[2]!.text).toBe("Customer");
  });
});

describe("narrowing, gaps, the filter and the sort (S41-02)", () => {
  it("narrows to an entity and the entities related to it directly (correction 10)", () => {
    const customer = named(base, "entity", "Customer");
    const t = lineageTableRows(input([retail], { columns: ["entity", "attr"], relatedTo: { workspaceId: WS, entityId: customer.id } }));
    const shown = new Set(texts(t, "entity"));
    expect(shown.has("Customer")).toBe(true);
    expect(shown.has("Sales Order")).toBe(true);
    expect(shown.has("Product")).toBe(false);
  });

  it("makes a gap only of a break from the source to the model (Łukasz, step 2's deviation 7)", () => {
    expect([...GAP_COLUMNS].sort()).toEqual(["attr", "col", "entity", "map", "table"]);
    expect(GAPS_TITLE).toBe("A missing source table, column, mapping, entity or attribute.");
    const t = lineageTableRows(input([retail], { columns: ["entity", "attr", "dim", "req", "rel", "concept"] }));
    // no requirement, no relationship, no dimensional attribute: never a gap while entity and attribute are there
    const noReq = t.rows.filter((r) => r.cells[t.columns.indexOf("req")]!.text === "" && r.cells[t.columns.indexOf("attr")]!.text !== "");
    expect(noReq.length).toBeGreaterThan(0);
    expect(noReq.every((r) => !r.gap)).toBe(true);
    // an unmapped attribute is one
    const src = lineageTableRows(input([retail], { columns: ["col", "map", "entity", "attr"] }));
    expect(src.rows.some((r) => r.gap && r.cells[src.columns.indexOf("attr")]!.text !== "" && r.cells[src.columns.indexOf("col")]!.text === "")).toBe(true);
  });

  it("counts the gaps, keeps only them with Only rows with a gap, filters by every word folded", () => {
    const all = lineageTableRows(input([retail], { columns: ["table", "col", "map", "entity", "attr"] }));
    expect(all.gaps).toBeGreaterThan(0);
    const gaps = lineageTableRows(input([retail], { columns: ["table", "col", "map", "entity", "attr"], gapsOnly: true }));
    expect(gaps.rows.length).toBe(all.gaps);
    expect(gaps.rows.every((r) => r.gap)).toBe(true);
    const f = lineageTableRows(input([retail], { columns: ["entity", "attr"], filter: "CUSTOMER emaIL" }));
    expect(f.rows.length).toBeGreaterThan(0);
    expect(f.rows.every((r) => r.cells.some((c) => /customer/i.test(c.text)) && r.cells.some((c) => /email/i.test(c.text)))).toBe(true);
  });

  it("sorts ascending and descending with empty cells last, and back to the grouped order", () => {
    const columns: PickKey[] = ["table", "col", "map", "entity", "attr"];
    const grouped = lineageTableRows(input([retail], { columns }));
    const asc = lineageTableRows(input([retail], { columns, sort: { column: "col", dir: 1 } }));
    const desc = lineageTableRows(input([retail], { columns, sort: { column: "col", dir: -1 } }));
    const filled = (t: TableRows) => texts(t, "col").filter(Boolean);
    expect(filled(asc)).toEqual([...filled(grouped)].sort((a, b) => a.localeCompare(b, "en", { numeric: true, sensitivity: "base" })));
    expect(filled(desc)).toEqual([...filled(asc)].reverse());
    for (const t of [asc, desc]) {
      const firstEmpty = texts(t, "col").indexOf("");
      if (firstEmpty >= 0) expect(texts(t, "col").slice(firstEmpty).every((x) => x === "")).toBe(true);
    }
    expect(lineageTableRows(input([retail], { columns, sort: null })).rows.map((r) => r.key)).toEqual(grouped.rows.map((r) => r.key));
  });

  it("leaves repeated leading values blank only while unsorted, with a line between groups", () => {
    const t = lineageTableRows(input([retail], { columns: ["entity", "attr", "req"] }));
    const view = tableRowsView(t, false);
    expect(view.some((r) => r.repeat[0])).toBe(true);
    expect(view.every((r) => !r.repeat[1] && !r.repeat[2])).toBe(true);
    expect(view.some((r) => r.groupStart)).toBe(true);
    const sorted = tableRowsView(t, true);
    expect(sorted.every((r) => r.repeat.every((x) => !x) && !r.groupStart)).toBe(true);
  });

  it("draws the first 500 and says so; the rows themselves carry every one", () => {
    const many = { columns: ["entity"] as const, rows: Array.from({ length: 620 }, (_, i) => ({ key: String(i), workspaceId: WS, gap: false, cells: [{ text: `E${i}` }] })), gaps: 0, infocube: false };
    expect(tableRowsView(many as unknown as TableRows, true)).toHaveLength(TABLE_LIMIT);
    expect(tableSummary(620, 12, false)).toBe("620 rows, the first 500 shown · 12 with a gap · one row per path over the ticked columns");
    expect(tableSummary(1, 1, true)).toBe("1 row · one row per path over the ticked columns");
  });

  it("gives no rows without a column", () => {
    const t = lineageTableRows(input([retail], { columns: [] }));
    expect(t.rows).toEqual([]);
    expect(t.columns).toEqual([]);
  });
});

describe("starts: an item, the results, more than one workspace", () => {
  it("from a column: only its own paths, and the drawer's requirements", () => {
    const email = items.find((i) => i.kind === "source_column" && i.name === "email_addr")!;
    const t = fromItem(retail, email);
    expect(t.rows.length).toBeGreaterThan(0);
    expect(new Set(t.rows.map((r) => r.cells[col(t, "col")]!.ref?.id))).toEqual(new Set([email.id]));
  });

  it("from a relationship: its own relationship only", () => {
    const rel = items.find((i) => i.kind === "relationship" && i.name.includes("places"))!;
    const t = fromItem(retail, rel);
    expect(new Set(t.rows.map((r) => r.cells[col(t, "rel")]!.ref?.id))).toEqual(new Set([rel.id]));
  });

  it("from the results: the union of their items' paths", () => {
    const a = item("entity", "Customer");
    const b = item("entity", "Product");
    const t = lineageTableRows(input([retail], { start: { kind: "items", items: [a, b] }, columns: ["entity", "attr"] }));
    expect(new Set(texts(t, "entity"))).toEqual(new Set(["Customer", "Product"]));
  });

  it("writes the workspace only while the rows span more than one (Łukasz, step 3's deviation 1)", () => {
    const db = demo();
    // a second workspace with rows of its own
    const other = workspace(snapshotOf(db, SEED_IDS.wsSales));
    const both = lineageTableRows(input([retail, other], { columns: ["entity"] }));
    expect(new Set(both.rows.map((r) => r.workspaceId)).size).toBe(2);
    expect(both.columns[0]).toBe("ws");
    expect(both.rows.every((r) => r.cells[0]!.text)).toBe(true);
    // one item as the start, the whole organization in scope: no Workspace column
    const customer = item("entity", "Customer");
    const one = lineageTableRows(input([retail, other], { start: { kind: "items", items: [customer] }, columns: ["entity", "attr"] }));
    expect(one.columns).toEqual(["entity", "attr"]);
    expect(one.rows.every((r) => r.cells.length === 2)).toBe(true);
  });
});

describe("the same answer as the drawer's Lineage (C1, S41-06)", () => {
  it("every item of the drawer's layers is in the table, which adds only the start's untouched attributes and columns", () => {
    const l = retail.requirements.lookup;
    const logical = new Set(live(base, "entity").filter((e) => e.model_level === "logical").map((e) => e.id));
    let checked = 0;
    for (const it of items) {
      const target = retail.target(it);
      const lineage = target && retail.index.lineageOf(target);
      if (!target || !lineage) continue;
      checked++;
      const t = fromItem(retail, it, PICKABLE);
      const refs = (key: string) => new Set(t.rows.map((r) => r.cells[col(t, key)]?.ref?.id).filter((x): x is string => !!x));
      const textsOf = (key: string) => new Set(t.rows.map((r) => r.cells[col(t, key)]?.text).filter(Boolean));
      // C1: an entity's own attributes; a concept's entities' of both levels (its Lineage walks both)
      const own = target.kind === "entity" ? [target.id] : target.kind === "concept" ? live(base, "entity").filter((e) => e.concept_id === target.id).map((e) => e.id) : [];
      const ownAttributes = new Set(own.flatMap((e) => (l.attributesOf.get(e) ?? []).map((a) => a.id)));
      // slice 42: a system's own columns are its tables' (its Lineage's tables are all its tables)
      const ownTables = target.kind === "source_table" ? [target.id] : target.kind === "source_system" ? lineage.tables : [];
      const ownColumns = new Set(ownTables.flatMap((x) => (l.columnsOf.get(x) ?? []).map((c) => c.id)));
      const label = `${it.kind} ${it.name}`;
      // columns and tables
      expect(refs("col"), label).toEqual(new Set([...lineage.columns, ...ownColumns]));
      const tables = new Set([...lineage.tables, ...[...ownColumns].map((c) => l.column.get(c)!.source_table_id)]);
      for (const x of ownTables) if (!(l.columnsOf.get(x)?.length)) tables.delete(x);
      expect(refs("table"), label).toEqual(tables);
      // logical attributes (the cells open a logical attribute as itself)
      const attrIds = new Set(t.rows.map((r) => r.cells[col(t, "attr")]!).filter((c) => c.ref?.kind === "attribute").map((c) => c.ref!.id));
      expect(attrIds, label).toEqual(new Set([...lineage.attributes, ...[...ownAttributes].filter((a) => !l.isDimensional(a))]));
      // logical entities
      expect(refs("entity"), label).toEqual(new Set(lineage.entities.filter((e) => logical.has(e))));
      // dimensional attributes, by their names ("{Dim}.{attribute}")
      const dimName = (id: string) => {
        const a = l.attribute.get(id)!;
        return `${live(base, "entity").find((e) => e.id === a.entity_id)!.name}.${a.name}`;
      };
      const dims = new Set([...textsOf("dim")].filter((x) => !String(x).endsWith("(whole entity)")));
      expect(dims, label).toEqual(new Set([...lineage.dimensional, ...[...ownAttributes].filter((a) => l.isDimensional(a))].map(dimName)));
      // requirements
      expect(refs("req"), label).toEqual(new Set(lineage.requirements));
    }
    expect(checked).toBeGreaterThan(100);
  }, 60_000);
});

describe("empty cells that make no gap (step 6)", () => {
  it("marks an empty requirement, concept or relationship cell as no gap; an empty source or model cell stays one", () => {
    const t = lineageTableRows(input([retail], { columns: ["table", "col", "map", "concept", "entity", "attr", "req", "rel"] }));
    const at = (k: string) => t.columns.indexOf(k as never);
    const empties = (k: string) => t.rows.map((r) => r.cells[at(k)]!).filter((c) => !c.text);
    for (const k of ["req", "rel", "relEnt"]) {
      expect(empties(k).length, k).toBeGreaterThan(0);
      expect(empties(k).every((c) => c.na), k).toBe(true);
    }
    for (const k of ["table", "col", "map", "attr"]) expect(empties(k).some((c) => !c.na), k).toBe(true);
  });
});
