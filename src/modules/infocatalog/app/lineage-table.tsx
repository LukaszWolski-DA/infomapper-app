"use client";

// The "Lineage table" tab (slice 41, S41-01, S41-02; the prototype's `linView`, `drawLtools`, `drawLin`, layout B,
// iterations 3 and 6): the start line ("Start from [this item | search results | everything in the scope] in [scope]
// related to [any entity | an entity]"), the quick picks, "Columns · n ▾", "Show ▾", "Filter the rows", the summary
// and the table in its own scrolling frame with a sticky header. The rows come from the server (`catalogTableAction`):
// every change asks again; nothing here builds, filters or sorts a row. A cell holding an item opens it in the drawer.
// Read only. Step 7 (Łukasz's notes 1, 3 and 4): the start item's name a link that opens it in the drawer; the rows
// holding the drawer's item highlighted; "{name} is not in these rows." with "Start from this item" above the table.

import { Popover } from "radix-ui";
import { buttonVariants } from "@/ui/components/button";
import { Check } from "@/ui/components/check";
import { chipVariants, filterChipVariants } from "@/ui/components/chip";
import { BreakAt, SortHeader, TABLE, TABLE_CELL, TABLE_CELL_BUTTON, TABLE_CURRENT_ROW, TABLE_FRAME, TABLE_LINK, TABLE_GAP_CELL, TABLE_GAP_ROW, TABLE_GROUP_ROW, type SortDirection } from "@/ui/components/data-table";
import { Input } from "@/ui/components/input";
import { MENU_CONTENT, MENU_HEAD } from "@/ui/components/menu";
import { Select } from "@/ui/components/select";
import { openPick } from "@/ui/pick-popover";
import { cn } from "@/ui/lib/utils";
import type { CatalogOrganization } from "@/domain/permissions";
import { GAPS_LABEL, GAPS_TITLE, NO_COLUMNS, NO_ROWS, PICK_LABELS, PICKABLE, QUICK_PICKS, SHOW_KEYS, SHOW_LABELS, tableSummary, type ColumnKey, type PickKey } from "../domain/lineage-table";
import { RESULTS_START, SCOPE_START, type TableState } from "../domain/table-address";
import { FOLLOW_TEXTS } from "../domain/table-follow";
import { cellRef, resultsLabel, rowsHolding, type CatalogTableView, type TableCellOut, type TableRowOut } from "../domain/table-view";
import { scopeOptions } from "../domain/view";

export const START_FROM = "Start from";
export const EVERYTHING = "Everything in the scope";
export const ANY_ENTITY = "any entity";
export const FILTER_ROWS = "Filter the rows";

export interface LineageTableProps {
  view: CatalogTableView;
  organization: CatalogOrganization;
  busy: boolean;
  /** The drawer's item (offered as "This item" when the table does not start from one). */
  drawerItem: { ref: string; label: string } | null;
  /** The item the drawer shows (its cells marked). */
  current: string | null;
  /** The row filter as typed (the page sends it 150 ms after the last keystroke). */
  filterText: string;
  onTable: (patch: Partial<TableState>) => void;
  onScope: (scope: string | null) => void;
  onFilter: (text: string) => void;
  /** Opens a cell's item (`{kind}:{workspaceId}:{id}`) in the drawer; its column and row (the arrows follow them). */
  onOpen: (ref: string, column: ColumnKey, row: number) => void;
  /** Step 7 (note 1): the start line's item name opens the start item in the drawer. */
  onStartItem: (ref: string) => void;
  /** Step 7 (note 4): the drawer's item is in none of the rows: its name, and "Start from this item". */
  missing: { name: string; onStart: () => void } | null;
  /** Slice 41 (S41-03, S41-04): "Markdown" and "CSV" beside the summary. */
  exportButtons?: React.ReactNode;
}

/** The same columns, in any order (a quick pick lists its own order; the state keeps the fixed one). */
const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x));

export function LineageTable({ view, organization, busy, drawerItem, current, filterText, onTable, onScope, onFilter, onOpen, onStartItem, missing, exportButtons }: LineageTableProps) {
  const t = view.state.table;
  const itemOption = view.startItem ?? drawerItem;
  const startValue = t.start === RESULTS_START ? RESULTS_START : t.start === SCOPE_START ? SCOPE_START : "item";
  const picks = PICKABLE.filter((k) => k !== "dim" || view.infocube);
  const shownCount = t.show.length + (t.gapsOnly ? 1 : 0);
  const holding = new Set(rowsHolding(view, current));
  const pickRelated = (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    openPick({
      at: { x: r.left, y: r.bottom + 4 },
      title: "Related to",
      note: "The entity and the entities related to it directly",
      placeholder: "Find an entity",
      empty: "No entity in the scope.",
      items: [{ id: "", label: ANY_ENTITY }, ...view.entities.map((x) => ({ id: x.ref, label: x.label }))],
      pick: ([id]) => onTable({ relatedTo: id || null }),
      testId: "picker-table-related",
    });
  };
  const sortOf = (k: ColumnKey): SortDirection => (t.sort?.column === k ? (t.sort.dir === 1 ? "ascending" : "descending") : null);
  const sortBy = (k: ColumnKey) => {
    const now = t.sort?.column === k ? t.sort.dir : 0;
    onTable({ sort: now === 0 ? { column: k, dir: 1 } : now === 1 ? { column: k, dir: -1 } : null });
  };
  const toggleColumn = (k: PickKey, on: boolean) => onTable({ columns: PICKABLE.filter((x) => (x === k ? on : t.columns.includes(x))) });
  const toggleShow = (k: (typeof SHOW_KEYS)[number], on: boolean) => onTable({ show: SHOW_KEYS.filter((x) => (x === k ? on : t.show.includes(x))) });

  return (
    <div data-testid="view-lineage-table" aria-busy={busy || undefined} className={cn(busy && "opacity-70")}>
      <div data-testid="line-table-start" className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[13px] text-im-ink-2">
        <span>{START_FROM}</span>
        <Select
          size="sm"
          aria-label={START_FROM}
          data-testid="select-table-start"
          className="w-auto max-w-[min(360px,100%)] font-medium text-im-ink"
          value={startValue}
          onChange={(e) => {
            const v = e.currentTarget.value;
            onTable({ start: v === "item" && itemOption ? itemOption.ref : v === RESULTS_START ? RESULTS_START : SCOPE_START });
          }}
        >
          {/* step 7 (note 1): while the table starts from the item, its name follows the select as a link */}
          {itemOption && <option value="item">{startValue === "item" && view.startItem ? "This item:" : `This item: ${itemOption.label}`}</option>}
          <option value={RESULTS_START}>{resultsLabel(view.state.q, view.results)}</option>
          <option value={SCOPE_START}>{EVERYTHING}</option>
        </Select>
        {startValue === "item" && view.startItem && (
          <button type="button" data-testid="button-table-start-item" title="Open it in the details" className={cn(TABLE_LINK, "max-w-[min(280px,100%)] truncate")} onClick={() => onStartItem(view.startItem!.ref)}>
            {view.startItem.label}
          </button>
        )}
        <span>in</span>
        <Select size="sm" aria-label="Scope" data-testid="select-table-scope" className="w-auto max-w-[min(320px,100%)] font-medium text-im-ink" value={view.state.scope ?? ""} onChange={(e) => onScope(e.currentTarget.value || null)}>
          {scopeOptions(organization).map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
        <span>related to</span>
        <button type="button" data-testid="button-table-related" aria-haspopup="dialog" className={cn(buttonVariants({ variant: "secondary", size: "sm" }), "max-w-[min(280px,100%)] font-medium")} onClick={pickRelated}>
          <span className="truncate">{view.relatedTo?.label ?? ANY_ENTITY}</span>
          <span aria-hidden>▾</span>
        </button>
      </div>

      <div data-testid="toolbar-table" className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick picks">
          {QUICK_PICKS.map((p) => {
            const on = same(p.columns, t.columns);
            return (
              <button key={p.label} type="button" data-testid="button-table-pick" data-pick={p.label} aria-pressed={on} className={filterChipVariants({ on })} onClick={() => onTable({ columns: p.columns })}>
                {p.label}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-1.5">
          <Popover.Root>
            <Popover.Trigger data-testid="button-table-columns" className={filterChipVariants({ on: t.columns.length > 0 })}>
              Columns · {t.columns.length} <span aria-hidden>▾</span>
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Content align="start" sideOffset={6} collisionPadding={8} data-testid="popover-table-columns" className={cn("z-50 w-[min(280px,calc(100vw-16px))] p-2", MENU_CONTENT)}>
                <h4 className={cn(MENU_HEAD, "px-1")}>
                  Columns <span className="font-normal normal-case tracking-normal">one row per path over the ticked columns</span>
                </h4>
                <div className="px-1">
                  {picks.map((k) => (
                    <Check key={k} data-testid="check-table-column" data-column={k} checked={t.columns.includes(k)} onChange={(e) => toggleColumn(k, e.currentTarget.checked)} label={PICK_LABELS[k]} />
                  ))}
                </div>
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
          <Popover.Root>
            <Popover.Trigger data-testid="button-table-show" className={filterChipVariants({ on: shownCount > 0 })}>
              Show{shownCount ? ` · ${shownCount}` : ""} <span aria-hidden>▾</span>
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Content align="start" sideOffset={6} collisionPadding={8} data-testid="popover-table-show" className={cn("z-50 w-[min(280px,calc(100vw-16px))] p-2", MENU_CONTENT)}>
                <h4 className={cn(MENU_HEAD, "px-1")}>Show</h4>
                <div className="px-1">
                  {SHOW_KEYS.map((k) => (
                    <Check key={k} data-testid="check-table-show" data-show={k} checked={t.show.includes(k)} onChange={(e) => toggleShow(k, e.currentTarget.checked)} label={SHOW_LABELS[k]} />
                  ))}
                  <Check data-testid="check-table-show" data-show="gaps" checked={t.gapsOnly} title={GAPS_TITLE} onChange={(e) => onTable({ gapsOnly: e.currentTarget.checked })} label={<span title={GAPS_TITLE}>{GAPS_LABEL}</span>} />
                </div>
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
        </div>
        <div className="relative ml-auto min-w-[200px] flex-[0_1_260px] max-[700px]:ml-0 max-[700px]:flex-1">
          <Input size="sm" type="search" data-testid="input-table-filter" aria-label={`${FILTER_ROWS}: any word in any cell`} placeholder={FILTER_ROWS} autoComplete="off" value={filterText} onChange={(e) => onFilter(e.currentTarget.value)} />
        </div>
      </div>

      <div className="pt-3">
        {missing && (
          <p data-testid="text-table-missing" className="m-0 mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-im-ink-3">
            <span className="min-w-0 [overflow-wrap:anywhere]">{FOLLOW_TEXTS.notInRows(missing.name, view.total > view.rows.length)}</span>
            <button type="button" data-testid="button-table-start-here" className={buttonVariants({ variant: "quiet", size: "sm" })} onClick={missing.onStart}>
              {FOLLOW_TEXTS.startHere}
            </button>
          </p>
        )}
        {!t.columns.length ? (
          <Empty testId="box-table-empty" reason="columns" title={NO_COLUMNS.title} text={NO_COLUMNS.text} />
        ) : !view.total ? (
          <Empty testId="box-table-empty" reason="rows" title={NO_ROWS.title} text={t.gapsOnly ? NO_ROWS.gaps : NO_ROWS.other} />
        ) : (
          <>
            <div className="flex items-center justify-between gap-2 pb-1.5">
              <p data-testid="text-table-summary" className="m-0 px-0.5 text-xs text-im-ink-3">
                {tableSummary(view.total, view.gaps, t.gapsOnly)}
              </p>
              {exportButtons}
            </div>
            <div data-testid="frame-table-lineage" className={TABLE_FRAME}>
              <table data-testid="table-lineage" className={TABLE}>
                <thead>
                  <tr>
                    {view.columns.map((c) => (
                      <SortHeader key={c.key} testId="button-table-sort" column={c.key} label={c.label} direction={sortOf(c.key)} onSort={() => sortBy(c.key)} />
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {view.rows.map((r, i) => (
                    <Row key={i} at={i} row={r} view={view} current={current} holds={holding.has(i)} onOpen={onOpen} />
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Row({ at, row, view, current, holds, onOpen }: { at: number; row: TableRowOut; view: CatalogTableView; current: string | null; holds: boolean; onOpen: (ref: string, column: ColumnKey, row: number) => void }) {
  return (
    <tr data-testid="row-lineage" data-gap={row.g ? "true" : undefined} data-current={holds ? "true" : undefined} className={cn(row.g && TABLE_GAP_ROW, row.gs && TABLE_GROUP_ROW, holds && TABLE_CURRENT_ROW)}>
      {row.c.map((c, j) => (
        <Cell key={view.columns[j]!.key} cell={c} column={view.columns[j]!.key} cellRef={cellRef(view, row, c)} current={current} onOpen={(ref) => onOpen(ref, view.columns[j]!.key, at)} />
      ))}
    </tr>
  );
}

function Cell({ cell, column, cellRef: ref, current, onOpen }: { cell: TableCellOut; column: ColumnKey; cellRef: string | null; current: string | null; onOpen: (ref: string) => void }) {
  const common = { "data-testid": "cell-lineage", "data-column": column };
  if (cell.na) return <td {...common} data-na="true" className={TABLE_CELL} />;
  if (!cell.t)
    return (
      <td {...common} data-gap="true" className={cn(TABLE_CELL, TABLE_GAP_CELL)}>
        –
      </td>
    );
  if (cell.rp) return <td {...common} data-repeat="true" data-ref={ref ?? undefined} title={cell.t} className={TABLE_CELL} />;
  const body = (
    <>
      <span className="inline-flex max-w-full items-baseline gap-1">
        {cell.dq && <span className="flex-none rounded-[3px] bg-im-warn-soft px-1 text-[10.5px] font-medium text-im-warn">DQ</span>}
        <span data-testid="text-lineage-cell" className={cn("min-w-0", cell.m && "font-mono text-[12px]", cell.mu && "text-im-ink-3")}>
          <BreakAt text={cell.t} />
        </span>
      </span>
      {cell.s && <small className="block text-[11.5px] text-im-ink-3">
          <BreakAt text={cell.s} />
        </small>}
      {cell.mk && cell.mk.length > 0 && (
        <span className="mt-0.5 flex flex-wrap gap-1">
          {cell.mk.map((m) => (
            <span key={m} className={chipVariants({ tone: m === "Personal data" || m === "PII" ? "pii" : "neutral" })}>
              {m}
            </span>
          ))}
        </span>
      )}
      {/* slice 45 (S45-04): Show's Tags and Owner and steward */}
      {cell.tg && cell.tg.length > 0 && (
        <span data-testid="text-lineage-tags" className="mt-0.5 block text-[11.5px] text-im-ink-3 [overflow-wrap:anywhere]">
          {cell.tg.map((t) => `#${t}`).join(" ")}
        </span>
      )}
      {cell.pp && (
        <span data-testid="text-lineage-people" className="mt-0.5 block text-[11.5px] text-im-ink-3 [overflow-wrap:anywhere]">
          {cell.pp}
        </span>
      )}
    </>
  );
  return (
    <td {...common} data-ref={ref ?? undefined} title={cell.ti} className={TABLE_CELL}>
      {ref ? (
        <button type="button" data-testid="button-lineage-cell" aria-current={current === ref || undefined} className={cn(TABLE_CELL_BUTTON, current === ref && "bg-im-logical-soft")} onClick={() => onOpen(ref)}>
          {body}
        </button>
      ) : (
        body
      )}
    </td>
  );
}

function Empty({ testId, reason, title, text }: { testId: string; reason: string; title: string; text: string }) {
  return (
    <div data-testid={testId} data-reason={reason} className="rounded-lg border border-dashed border-im-line bg-im-surface p-[22px] text-im-ink-2">
      <h3 className="m-0 mb-1.5 text-[15px] font-semibold text-im-ink">{title}</h3>
      {text}
    </div>
  );
}
