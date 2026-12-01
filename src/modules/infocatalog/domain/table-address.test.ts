import { describe, expect, it } from "vitest";
import { addressOf, stateFromInput, stateOf } from "./address";
import { DEFAULT_COLUMNS, DEFAULT_SHOW, QUICK_PICKS } from "./lineage-table";
import { DEFAULT_TABLE, ROW_FILTER_MAX, tableStateOf, tabOf, type TableState } from "./table-address";

const WS = "01900000-0000-7000-8000-00000000000a";
const ID = "01900000-0000-7000-8000-00000000000b";
const ENTITY = `entity:${WS}:${ID}`;
const params = (address: string): Record<string, string | string[]> => {
  const out: Record<string, string | string[]> = {};
  for (const [k, v] of new URL(address, "http://x").searchParams) {
    const had = out[k];
    out[k] = had === undefined ? v : Array.isArray(had) ? [...had, v] : [had, v];
  }
  return out;
};

describe("the lineage table's address (slice 41, § 7)", () => {
  it("leaves the defaults out: the Search tab and the default table add nothing", () => {
    expect(addressOf({ ...stateOf({}, "o") })).toBe("/catalog?org=o");
    expect(tableStateOf({})).toEqual(DEFAULT_TABLE);
    expect(DEFAULT_TABLE.columns).toEqual(DEFAULT_COLUMNS);
    expect(DEFAULT_TABLE.show).toEqual(DEFAULT_SHOW);
  });

  it("round-trips every setting, beside the search's and the drawer's", () => {
    const table: TableState = {
      start: ENTITY,
      columns: QUICK_PICKS[2]!.columns,
      show: ["types", "classes"],
      gapsOnly: true,
      relatedTo: ENTITY,
      filter: "e-mail źródło",
      sort: { column: "col", dir: -1 },
    };
    const state = { ...stateOf({ q: "customer", f: "class:PII" }, "o"), tab: "lineage" as const, table, item: `attribute:${WS}:${ID}` };
    const address = addressOf(state);
    expect(address).toContain("tab=lineage");
    expect(address).toContain("cols=table%2Ccol%2Cmap%2Centity%2Cattr%2Creq");
    expect(address).toContain("show=types%2Cclasses%2Cgaps");
    expect(address).toContain("sort=col.desc");
    expect(address.indexOf("item=")).toBeGreaterThan(address.indexOf("sort="));
    expect(stateOf(params(address), "o")).toEqual(state);
  });

  it("keeps the start apart from the drawer's item (correction 9)", () => {
    const s = stateOf({ tab: "lineage", start: ENTITY, item: `attribute:${WS}:${ID}` }, "o");
    expect(s.table.start).toBe(ENTITY);
    expect(s.item).toBe(`attribute:${WS}:${ID}`);
    expect(tableStateOf({ start: "results" }).start).toBe("results");
  });

  it("writes no column and no Show tick as empty values", () => {
    const none = { ...DEFAULT_TABLE, columns: [], show: [] };
    const address = addressOf({ ...stateOf({}, "o"), tab: "lineage", table: none });
    expect(address).toBe("/catalog?org=o&tab=lineage&cols=&show=");
    expect(stateOf(params(address), "o").table).toEqual(none);
  });

  it("reads odd values leniently, never as an error", () => {
    expect(tabOf({ tab: "other" })).toBe("search");
    expect(tabOf({ tab: ["lineage", "x"] })).toBe("search");
    const t = tableStateOf({ start: "not:a:ref", cols: "attr,nope,entity,attr", show: "gaps,bold", rel: `attribute:${WS}:${ID}`, sort: "nope.asc", lf: "x".repeat(300) });
    expect(t.start).toBe("scope");
    expect(t.columns).toEqual(["entity", "attr"]);
    expect(t.show).toEqual([]);
    expect(t.gapsOnly).toBe(true);
    expect(t.relatedTo).toBeNull();
    expect(t.sort).toBeNull();
    expect(t.filter).toHaveLength(ROW_FILTER_MAX);
    expect(tableStateOf({ sort: "req.asc" }).sort).toEqual({ column: "req", dir: 1 });
    expect(tableStateOf({ sort: "req.up" }).sort).toBeNull();
  });

  it("reads a state the browser sent as the address reads it (the server actions)", () => {
    const state = { ...stateOf({ q: "a", f: "class:PII" }, "o"), tab: "lineage" as const, table: { ...DEFAULT_TABLE, columns: QUICK_PICKS[1]!.columns, show: [], gapsOnly: true, sort: { column: "attr" as const, dir: 1 as const } } };
    expect(stateFromInput(state)).toEqual(state);
    expect(stateFromInput({ org: "o", tab: 5, table: { columns: ["x", 3], sort: { column: "nope" } } })).toEqual({ ...stateOf({}, "o"), table: { ...DEFAULT_TABLE, columns: [] } });
    expect(stateFromInput({ q: "a" })).toBeNull();
    expect(stateFromInput(null)).toBeNull();
  });
});
