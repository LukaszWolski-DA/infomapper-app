// The lineage table's state in the catalog's address (slice 41, S41-01, S41-02; acceptance § 7, corrections 8 and 9),
// beside slice 39's and 40's parameters: only what differs from the defaults, read leniently (an unknown or odd value
// reads as its default, never as an error; the rights decide what a reference shows).
//   tab=lineage                         the tab (absent: Search)
//   start=results | {kind}:{ws}:{id}    "Start from" (absent: everything in the scope); apart from the drawer's `item=`
//   cols=table,col,map                  the ticked columns in their fixed order (absent: the default pick; empty: none)
//   show=types,status,classes,gaps      Show's ticks and "Only rows with a gap" (absent: Statuses; empty: none)
//   rel={kind}:{ws}:{id}                "Related to" an entity
//   lf=…                                "Filter the rows", at most 200 characters
//   sort={column}.asc | .desc           the sort (absent: the grouped order)

import { itemRefText, parseItemRef } from "./item";
import { COLUMN_ORDER, DEFAULT_COLUMNS, DEFAULT_SHOW, PICKABLE, SHOW_KEYS, type ColumnKey, type PickKey, type ShowKey } from "./lineage-table";

export type CatalogTabKey = "search" | "lineage";

export interface TableState {
  /** "scope": everything in the scope; "results": the search's results; else an item's reference. */
  readonly start: string;
  readonly columns: readonly PickKey[];
  readonly show: readonly ShowKey[];
  readonly gapsOnly: boolean;
  /** "Related to": an entity's reference, or none. */
  readonly relatedTo: string | null;
  readonly filter: string;
  readonly sort: { readonly column: ColumnKey; readonly dir: 1 | -1 } | null;
}

export const SCOPE_START = "scope";
export const RESULTS_START = "results";
/** The longest row filter the address keeps (longer text is cut). */
export const ROW_FILTER_MAX = 200;

export const DEFAULT_TABLE: TableState = { start: SCOPE_START, columns: DEFAULT_COLUMNS, show: DEFAULT_SHOW, gapsOnly: false, relatedTo: null, filter: "", sort: null };

type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined): string | undefined => (typeof v === "string" ? v : undefined);
const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x, i) => x === b[i]);
const listOf = <T extends string>(text: string, known: readonly T[]): T[] => {
  const asked = new Set(text.split(",").map((x) => x.trim()));
  return known.filter((k) => asked.has(k));
};

export function tabOf(params: Params): CatalogTabKey {
  return one(params.tab) === "lineage" ? "lineage" : "search";
}

export function tableStateOf(params: Params): TableState {
  const start = one(params.start);
  const ref = start ? parseItemRef(start) : null;
  const cols = one(params.cols);
  const show = one(params.show);
  const rel = one(params.rel);
  const relRef = rel ? parseItemRef(rel) : null;
  const sort = /^([a-zA-Z]+)\.(asc|desc)$/.exec(one(params.sort) ?? "");
  const shown = show === undefined ? null : listOf(show, [...SHOW_KEYS, "gaps"] as const);
  const columns = cols === undefined ? DEFAULT_COLUMNS : listOf(cols, PICKABLE);
  const sortColumn = sort && (COLUMN_ORDER as readonly string[]).includes(sort[1]!) ? (sort[1] as ColumnKey) : null;
  return {
    start: start === RESULTS_START ? RESULTS_START : ref ? itemRefText(ref) : SCOPE_START,
    columns,
    show: shown === null ? DEFAULT_SHOW : shown.filter((k): k is ShowKey => k !== "gaps"),
    gapsOnly: !!shown?.includes("gaps"),
    relatedTo: relRef && relRef.kind === "entity" ? itemRefText(relRef) : null,
    filter: (one(params.lf) ?? "").slice(0, ROW_FILTER_MAX),
    sort: sortColumn ? { column: sortColumn, dir: sort![2] === "asc" ? 1 : -1 } : null,
  };
}

/** The table's parameters onto an address: only what differs from the defaults. */
export function tableParams(tab: CatalogTabKey, t: TableState, p: URLSearchParams): void {
  if (tab === "lineage") p.set("tab", "lineage");
  if (t.start !== SCOPE_START) p.set("start", t.start);
  if (!same(t.columns, DEFAULT_COLUMNS)) p.set("cols", PICKABLE.filter((k) => t.columns.includes(k)).join(","));
  const show = [...SHOW_KEYS.filter((k) => t.show.includes(k)), ...(t.gapsOnly ? ["gaps"] : [])];
  if (!same(show, DEFAULT_SHOW)) p.set("show", show.join(","));
  if (t.relatedTo) p.set("rel", t.relatedTo);
  if (t.filter) p.set("lf", t.filter);
  if (t.sort) p.set("sort", `${t.sort.column}.${t.sort.dir === 1 ? "asc" : "desc"}`);
}
