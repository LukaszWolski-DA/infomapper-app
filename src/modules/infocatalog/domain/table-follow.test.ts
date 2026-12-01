import { describe, expect, it } from "vitest";
import { columnsFor, DEFAULT_COLUMNS, QUICK_PICKS } from "./lineage-table";
import { columnOfKind, contextKey, FOLLOW_TEXTS, followColumn, nextInColumn, tableOnOpen, type TableContext } from "./table-follow";
import { DEFAULT_TABLE, RESULTS_START, SCOPE_START, type TableState } from "./table-address";
import { columnRefs, rowsHolding, type CatalogTableView } from "./table-view";

const WS = "01900000-0000-7000-8000-00000000000a";
const ENTITY = `entity:${WS}:01900000-0000-7000-8000-00000000000b`;
const COLUMN = `source_column:${WS}:01900000-0000-7000-8000-00000000000c`;
const NONE: TableContext = { item: null, q: "", kind: "all", filters: [], conditions: [] };
const used: TableState = { start: SCOPE_START, columns: QUICK_PICKS[1]!.columns, show: ["types"], gapsOnly: true, relatedTo: ENTITY, filter: "orders", sort: { column: "attr", dir: -1 } };

describe("the tab takes the context (slice 41, step 7, note 2)", () => {
  it("the first opening without a context: correction 8's defaults, everything in the scope", () => {
    expect(tableOnOpen(null, NONE, DEFAULT_TABLE)).toEqual(DEFAULT_TABLE);
    expect(DEFAULT_TABLE.columns).toEqual(DEFAULT_COLUMNS);
  });

  it("an unchanged context keeps the table's settings", () => {
    expect(tableOnOpen(contextKey(NONE), NONE, used)).toBeNull();
    const ctx = { ...NONE, item: ENTITY, q: "customer", filters: ["b", "a"] };
    expect(tableOnOpen(contextKey({ ...ctx, filters: ["a", "b"], q: " customer " }), ctx, used)).toBeNull();
  });

  it("an item in the drawer: This item with its kind's layers, as Open as a table", () => {
    const next = tableOnOpen(contextKey(NONE), { ...NONE, item: ENTITY, q: "customer" }, used)!;
    expect(next).toEqual({ start: ENTITY, columns: columnsFor("entity"), show: ["types"], gapsOnly: false, relatedTo: null, filter: "", sort: null });
    expect(tableOnOpen(null, { ...NONE, item: COLUMN }, DEFAULT_TABLE)!.columns).toEqual(columnsFor("source_column"));
  });

  it("a search text, facets or conditions without an item: Search results, the columns kept", () => {
    expect(tableOnOpen(contextKey(NONE), { ...NONE, q: "order" }, used)).toEqual({ ...used, start: RESULTS_START });
    expect(tableOnOpen(contextKey(NONE), { ...NONE, filters: ["status:approved"] }, used)!.start).toBe(RESULTS_START);
    expect(tableOnOpen(contextKey(NONE), { ...NONE, conditions: ["no.req"] }, used)!.start).toBe(RESULTS_START);
    // the first time: the defaults with Search results
    expect(tableOnOpen(null, { ...NONE, q: "order" }, used)).toEqual({ ...DEFAULT_TABLE, start: RESULTS_START });
  });

  it("nothing left: everything in the scope, the columns kept; an item without a table counts as none", () => {
    const was = contextKey({ ...NONE, q: "order" });
    expect(tableOnOpen(was, NONE, { ...used, start: RESULTS_START })).toEqual({ ...used, start: SCOPE_START });
    const classification = `classification:${WS}:01900000-0000-7000-8000-00000000000d`;
    expect(tableOnOpen(was, { ...NONE, item: classification }, used)).toEqual({ ...used, start: SCOPE_START });
    // a kind tab alone changes the context but is no search: everything
    expect(tableOnOpen(contextKey(NONE), { ...NONE, kind: "entity" }, used)).toEqual({ ...used, start: SCOPE_START });
  });
});

describe("the arrows' next cell (slice 41, step 7, note 3)", () => {
  const refs = ["a", "a", "b", null, "b", "c", "a"];

  it("moves to the next or previous row with another item, skipping the same item and empty cells", () => {
    expect(nextInColumn(refs, 0, "a", 1)).toBe(2);
    expect(nextInColumn(refs, 1, "a", 1)).toBe(2);
    expect(nextInColumn(refs, 2, "b", 1)).toBe(5);
    expect(nextInColumn(refs, 4, "b", 1)).toBe(5);
    expect(nextInColumn(refs, 5, "c", -1)).toBe(4);
    expect(nextInColumn(refs, 4, "b", -1)).toBe(1);
  });

  it("from the row last opened, else the first row holding the item", () => {
    expect(nextInColumn(refs, 6, "a", -1)).toBe(5);
    expect(nextInColumn(refs, null, "a", 1)).toBe(2);
    // the row remembered holds another item now: the first row with the current one
    expect(nextInColumn(refs, 5, "b", 1)).toBe(5);
  });

  it("none at the ends or for an item in no row", () => {
    expect(nextInColumn(refs, 0, "a", -1)).toBeNull();
    expect(nextInColumn(refs, 6, "a", 1)).toBeNull();
    expect(nextInColumn(refs, null, "z", 1)).toBeNull();
    expect(nextInColumn(refs, null, null, 1)).toBeNull();
    expect(nextInColumn(["a", "a"], 0, "a", 1)).toBeNull();
  });

  it("follows the column the item was opened from, else its kind's; only a shown column", () => {
    expect(followColumn(["col", "attr", "req"], "req", ENTITY)).toBe("req");
    expect(followColumn(["col", "attr"], "req", COLUMN)).toBe("col");
    expect(followColumn(["attr"], null, ENTITY)).toBeNull();
    expect(columnOfKind("measure")).toBe("dim");
    expect(columnOfKind("classification")).toBeNull();
  });

  it("reads a column's references and the rows holding an item from the page's rows", () => {
    const view: Pick<CatalogTableView, "workspaces" | "columns" | "rows"> = {
      workspaces: [WS],
      columns: [
        { key: "col", label: "Source column" },
        { key: "entity", label: "Entity" },
      ],
      rows: [
        { w: 0, c: [{ t: "c1", r: COLUMN.slice(0, COLUMN.indexOf(":")) + COLUMN.slice(COLUMN.indexOf(WS) + WS.length) }, { t: "E", r: `entity:${ENTITY.split(":")[2]}` }] },
        { w: 0, c: [{ t: "" }, { t: "E", r: `entity:${ENTITY.split(":")[2]}`, rp: 1 }] },
      ],
    };
    expect(columnRefs(view, "col")).toEqual([COLUMN, null]);
    expect(columnRefs(view, "entity")).toEqual([ENTITY, ENTITY]);
    expect(columnRefs(view, "req")).toEqual([null, null]);
    expect(rowsHolding(view, ENTITY)).toEqual([0, 1]);
    expect(rowsHolding(view, COLUMN)).toEqual([0]);
    expect(rowsHolding(view, null)).toEqual([]);
  });
});

describe("the follow texts (slice 41, Łukasz's answers to step 7b)", () => {
  it("names the column added and says which rows the item is not in", () => {
    expect(FOLLOW_TEXTS.columnAdded("Source column")).toBe("Column added: Source column");
    expect(FOLLOW_TEXTS.notInRows("Customer", false)).toBe("Customer is not in these rows.");
    expect(FOLLOW_TEXTS.notInRows("Customer", true)).toBe("Customer is not in the first 500 rows.");
  });
});
