// The lineage table as the browser receives it (slice 41, S41-01, S41-02; step 2's deviation 1): the first 500 rows
// with their grouping, without the export details, each cell's item as one short reference (`{kind}:{id}`, the row's
// workspace by its place in `workspaces`), short keys; the counts of every row; what the start line names. Plain data,
// built on the server (`catalogTableView` in the composition root). Pure.

import type { Uuid } from "@/domain/ids";
import { COLUMN_LABELS, tableRowsView, type ColumnKey, type TableCell, type TableRows } from "./lineage-table";
import type { CatalogState } from "./view";

/** A cell: `t` its text, `s` the line under it, `r` the item it opens, the rest flags and its tooltip and marks. */
export interface TableCellOut {
  readonly t: string;
  readonly s?: string;
  readonly r?: string;
  /** Not a gap although empty. */
  readonly na?: 1;
  /** Mono (a physical name). */
  readonly m?: 1;
  /** Muted ("(whole entity)"). */
  readonly mu?: 1;
  /** A data quality rule. */
  readonly dq?: 1;
  /** The tooltip (a rule). */
  readonly ti?: string;
  /** The classifications or an attribute's marks. */
  readonly mk?: readonly string[];
  /** Slice 45: the item's tags (Show's Tags). */
  readonly tg?: readonly string[];
  /** Slice 45: "Owner: … · Steward: …" (Show's Owner and steward). */
  readonly pp?: string;
  /** A leading value repeating the row above (left blank while unsorted). */
  readonly rp?: 1;
}

export interface TableRowOut {
  /** The workspace's place in `workspaces`. */
  readonly w: number;
  /** A gap (a break from the source to the model). */
  readonly g?: 1;
  /** A line above: the first column's value changed (while unsorted). */
  readonly gs?: 1;
  readonly c: readonly TableCellOut[];
}

export interface CatalogTableView {
  /** The state the rows answer (an unreadable start or "related to" dropped, C7's rule). */
  readonly state: CatalogState;
  readonly columns: readonly { readonly key: ColumnKey; readonly label: string }[];
  readonly workspaces: readonly Uuid[];
  /** The first 500. */
  readonly rows: readonly TableRowOut[];
  /** Every row (the summary's n). */
  readonly total: number;
  /** Rows with a gap among every row, before "Only rows with a gap". */
  readonly gaps: number;
  /** InfoCube is on in a workspace in scope: "Dimensional attribute" is offered. */
  readonly infocube: boolean;
  /** The start item's words ("entity Customer"), when the table starts from one. */
  readonly startItem: { readonly ref: string; readonly label: string } | null;
  /** The search's results (all of them): "Search results: "{q}" ({n})". */
  readonly results: number;
  /** "Related to"'s entity, when one is set. */
  readonly relatedTo: { readonly ref: string; readonly label: string } | null;
  /** The logical entities in scope, for "Related to"'s picker, by name. */
  readonly entities: readonly { readonly ref: string; readonly label: string }[];
}

function cellOut(c: TableCell, repeat: boolean): TableCellOut {
  return {
    t: c.text,
    ...(c.sub ? { s: c.sub } : {}),
    ...(c.ref ? { r: `${c.ref.kind}:${c.ref.id}` } : {}),
    ...(c.na ? { na: 1 as const } : {}),
    ...(c.mono ? { m: 1 as const } : {}),
    ...(c.muted ? { mu: 1 as const } : {}),
    ...(c.dq ? { dq: 1 as const } : {}),
    ...(c.title ? { ti: c.title } : {}),
    ...(c.marks?.length ? { mk: c.marks } : {}),
    ...(c.tags?.length ? { tg: c.tags } : {}),
    ...(c.people ? { pp: c.people } : {}),
    ...(repeat ? { rp: 1 as const } : {}),
  };
}

/** The page's part of the rows: the first 500 with their grouping, the workspaces by place. */
export function tableRowsOut(t: TableRows, sorted: boolean): { workspaces: Uuid[]; rows: TableRowOut[] } {
  const workspaces: Uuid[] = [];
  const at = (id: Uuid) => {
    const i = workspaces.indexOf(id);
    return i >= 0 ? i : workspaces.push(id) - 1;
  };
  const rows = tableRowsView(t, sorted).map((r) => ({
    w: at(r.workspaceId),
    ...(r.gap ? { g: 1 as const } : {}),
    ...(r.groupStart ? { gs: 1 as const } : {}),
    c: r.cells.map((c, i) => cellOut(c, r.repeat[i]!)),
  }));
  return { workspaces, rows };
}

export const columnViews = (columns: readonly ColumnKey[]) => columns.map((key) => ({ key, label: COLUMN_LABELS[key] }));

/** "Search results: "{q}" ({n})" or "Search results ({n})". */
export const resultsLabel = (q: string, n: number): string => `Search results${q.trim() ? `: “${q.trim()}”` : ""} (${n.toLocaleString("en")})`;

/** A cell's item as the drawer's reference (`{kind}:{workspaceId}:{id}`), or none (slice 41, step 7). */
export function cellRef(view: Pick<CatalogTableView, "workspaces">, row: TableRowOut, cell: TableCellOut): string | null {
  if (!cell.r) return null;
  const i = cell.r.indexOf(":");
  return `${cell.r.slice(0, i)}:${view.workspaces[row.w]}:${cell.r.slice(i + 1)}`;
}

/** Each row's item in one column (null for none, or when the column is not shown): what the arrows walk (note 3). */
export function columnRefs(view: Pick<CatalogTableView, "workspaces" | "columns" | "rows">, column: ColumnKey): (string | null)[] {
  const j = view.columns.findIndex((c) => c.key === column);
  return view.rows.map((r) => (j < 0 ? null : cellRef(view, r, r.c[j]!)));
}

/** The rows holding an item in any cell, in order (note 4: highlighted, the first scrolled into view). */
export function rowsHolding(view: Pick<CatalogTableView, "workspaces" | "rows">, ref: string | null): number[] {
  if (!ref) return [];
  const out: number[] = [];
  view.rows.forEach((r, i) => {
    if (r.c.some((c) => cellRef(view, r, c) === ref)) out.push(i);
  });
  return out;
}
