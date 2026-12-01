// The lineage table and the drawer together (slice 41, step 7: Łukasz's acceptance notes 2 to 4). Pure.
//   - Which column holds an item of each kind (the cells' references in `lineage-table.ts`).
//   - The tab takes the context (note 2): when "Lineage table" opens and the context (the drawer's item, the search's
//     text, kind tab, facets and conditions) differs from what the table saw last, it starts from the item, the search's
//     results or everything in the scope; an unchanged context keeps the table's settings.
//   - The arrows' next cell (note 3): the previous or next row's item in one column, skipping rows with the same item.

import { columnsFor, startsTable, TABLE_LIMIT, type ColumnKey, type PickKey } from "./lineage-table";
import { DEFAULT_TABLE, RESULTS_START, SCOPE_START, type TableState } from "./table-address";
import { parseItemRef } from "./item";

/** The column whose cells hold an item of each kind; none for a kind no cell holds (a dimensional mapping, a classification). */
const KIND_COLUMN: Readonly<Record<string, PickKey>> = {
  source_system: "system",
  source_table: "table",
  source_column: "col",
  mapping: "map",
  concept: "concept",
  entity: "entity",
  attribute: "attr",
  requirement: "req",
  relationship: "rel",
  fact: "dim",
  dimension: "dim",
  measure: "dim",
  key: "dim",
};

export const columnOfKind = (kind: string): PickKey | null => KIND_COLUMN[kind] ?? null;

/** What the table takes as its context when its tab opens (note 2). */
export interface TableContext {
  /** The drawer's item (or the details window's), `{kind}:{workspaceId}:{id}`. */
  readonly item: string | null;
  readonly q: string;
  readonly kind: string;
  readonly filters: readonly string[];
  readonly conditions: readonly string[];
}

/** The context as one comparable text. */
export const contextKey = (c: TableContext): string => JSON.stringify([c.item ?? "", c.q.trim(), c.kind, [...c.filters].sort(), [...c.conditions].sort()]);

/**
 * Note 2: the table's settings when its tab opens. `last` is the context the table saw last (`contextKey`; null when the
 * table was never opened in this page). An unchanged context keeps the settings (null). Otherwise: an item with a table
 * → "This item" with its kind's layers (as "Open as a table": no row filter, sort, "related to" or gaps only); else a
 * search text, facets or conditions → "Search results"; else "Everything in the scope". Correction 8's defaults (Model →
 * requirements, Statuses) only the first time without a context; later the columns and Show stay as they were.
 */
export function tableOnOpen(last: string | null, context: TableContext, table: TableState): TableState | null {
  if (last !== null && last === contextKey(context)) return null;
  const ref = parseItemRef(context.item);
  if (ref && startsTable(ref.kind)) return { start: context.item!, columns: columnsFor(ref.kind), show: table.show, gapsOnly: false, relatedTo: null, filter: "", sort: null };
  const base = last === null ? DEFAULT_TABLE : table;
  if (context.q.trim() || context.filters.length || context.conditions.length) return { ...base, start: RESULTS_START };
  return { ...base, start: SCOPE_START };
}

/**
 * Note 3: the row the arrows move to in one column. `refs` holds each row's item in that column (null for none), `at`
 * the row last opened (or highlighted), `current` the item shown. From `at` when it holds `current`, else from the first
 * row that does; rows with the same item, or none, are skipped. Null at the ends, or when `current` is in no row.
 */
export function nextInColumn(refs: readonly (string | null)[], at: number | null, current: string | null, step: 1 | -1): number | null {
  if (!current) return null;
  const from = at !== null && refs[at] === current ? at : refs.indexOf(current);
  if (from < 0) return null;
  for (let j = from + step; j >= 0 && j < refs.length; j += step) if (refs[j] && refs[j] !== current) return j;
  return null;
}

/** The column the arrows follow: the one the last item was opened from in the table, else the column of the item's kind; shown only. */
export function followColumn(shown: readonly ColumnKey[], opened: ColumnKey | null, current: string | null): ColumnKey | null {
  if (opened && shown.includes(opened)) return opened;
  const ref = parseItemRef(current);
  const col = ref ? columnOfKind(ref.kind) : null;
  return col && shown.includes(col) ? col : null;
}

/**
 * Note 4: "Column added: {Column}" (Łukasz's answers to step 7b), "{name} is not in these rows." or, when the table has
 * more rows than it shows, "{name} is not in the first 500 rows.", "Start from this item".
 */
export const FOLLOW_TEXTS = {
  columnAdded: (label: string) => `Column added: ${label}`,
  notInRows: (name: string, more: boolean) => (more ? `${name} is not in the first ${TABLE_LIMIT.toLocaleString("en")} rows.` : `${name} is not in these rows.`),
  startHere: "Start from this item",
  previous: "Previous item",
  next: "Next item",
} as const;
