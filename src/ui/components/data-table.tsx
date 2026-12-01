// Slice 41 (S41-01, S41-02; D-89: a new shared piece goes into the design system): a data table in a frame of its own,
// which scrolls both ways with a sticky header (the prototype's `.pf-lscroll` and `.pf-lt`), so a wide table never makes
// the page wider than the screen; a sortable column header (`SortHeader`: a button, ↑ or ↓ after its name, `aria-sort`
// on the header cell); a cell that opens its item (`TABLE_CELL_BUTTON`); a gap cell and a gap row in the warning colour.

import type { ReactNode } from "react"
import { cn } from "@/ui/lib/utils"

/** The frame: scrolls inside itself, at most most of the screen's height. */
export const TABLE_FRAME = "relative max-h-[calc(100dvh-220px)] min-h-[160px] overflow-auto rounded-md border border-im-line bg-im-surface"
export const TABLE = "w-max min-w-full border-collapse text-[12.5px]"
export const TABLE_HEAD_CELL = "sticky top-0 z-[1] border-b border-im-line bg-im-surface p-0 text-left align-bottom font-medium text-im-ink-3"
/**
 * A cell: at most 280 px and at least 96 px wide (slice 41, Łukasz's answers to step 7b), so a short name such as
 * "Customer" stays on one line; a text never breaks inside a word (`BreakAt` offers its separators as breaks).
 */
export const TABLE_CELL = "min-w-24 max-w-[280px] border-b border-im-line/70 px-2.5 py-1.5 align-top [overflow-wrap:normal] [word-break:normal]"
/** A gap: "–" on the warning colour. */
export const TABLE_GAP_CELL = "bg-im-warn-soft/60 text-im-warn"
/** A row with a gap (the prototype's `.pf-gaprow`): a mark at its start. */
export const TABLE_GAP_ROW = "[&>td:first-child]:shadow-[inset_3px_0_0_var(--im-warn)]"
/** The first row of a new group (the prototype's `.pf-grp`). */
export const TABLE_GROUP_ROW = "[&>td]:border-t [&>td]:border-t-im-line-control/60"
/** A row holding the item shown beside the table (slice 41, step 7). */
export const TABLE_CURRENT_ROW = "[&>td]:bg-im-logical-soft/55"
/** A text that opens an item, drawn as a link (the lineage table's start item, slice 41, step 7). */
export const TABLE_LINK =
  "inline-block min-h-target rounded-sm px-0.5 text-left leading-6 font-medium text-im-logical underline decoration-im-logical/40 underline-offset-2 outline-none hover:decoration-im-logical focus-visible:outline-2 focus-visible:outline-im-logical"
/** A cell's item, a button that opens it. */
export const TABLE_CELL_BUTTON =
  "-mx-1 -my-0.5 inline-flex min-h-target max-w-full flex-col items-start rounded-sm px-1 py-0.5 text-left text-im-ink outline-none hover:bg-im-hover focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-im-logical"

/** The characters after which a long name may break: a path's separators and an identifier's underscore. */
const BREAK_AFTER = /([./_])/

/**
 * A cell's text that wraps at spaces and, inside a long name, only after a separator (`customers.email_addr`,
 * `crmprod/dbo`), never inside a word: a `<wbr>` after each separator, no other change to the text.
 */
export function BreakAt({ text }: { text: string }) {
  const parts = text.split(BREAK_AFTER)
  if (parts.length === 1) return <>{text}</>
  return (
    <>
      {parts.map((p, i) => (i % 2 === 1 ? <span key={i}>{p}<wbr /></span> : p))}
    </>
  )
}

export type SortDirection = "ascending" | "descending" | null

/** A column's header: a button that sorts by it; ↑ ascending, ↓ descending, nothing in the grouped order. */
export function SortHeader({ label, direction, onSort, testId, column }: { label: ReactNode; direction: SortDirection; onSort: () => void; testId?: string; column?: string }) {
  return (
    <th scope="col" aria-sort={direction ?? "none"} className={TABLE_HEAD_CELL}>
      <button
        type="button"
        data-testid={testId}
        data-column={column}
        title="Sort by this column"
        onClick={onSort}
        className={cn(
          "flex min-h-target w-full items-center gap-1 whitespace-nowrap px-2.5 py-1.5 text-left text-[11.5px] font-medium text-im-ink-3 outline-none hover:text-im-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-im-logical",
          direction && "text-im-ink",
        )}
      >
        {label}
        {direction && <span aria-hidden>{direction === "ascending" ? "↑" : "↓"}</span>}
      </button>
    </th>
  )
}
