// Slice 54 (D-T7): a portfolio status's mark, 10 px (prototype 18's `.pp-d`): Live a filled dot in the mapping colour, In
// build a filled dot in the accent, Designed a ring in the accent, Idea a dashed ring. The mark is never alone: it is
// `aria-hidden` and its word follows it (S54-03), so a status never rests on colour.
import { cva } from "class-variance-authority"
import { cn } from "@/ui/lib/utils"
import { PORTFOLIO_STATUSES, STATUS_WORDS, type PortfolioStatus } from "@/domain/portfolio/portfolio"

export const statusMarkVariants = cva("inline-block size-2.5 flex-none rounded-full", {
  variants: {
    status: {
      live: "bg-im-map",
      build: "bg-im-logical",
      designed: "border-2 border-im-logical",
      idea: "border-2 border-dashed border-im-line-control",
    } satisfies Record<PortfolioStatus, string>,
  },
})

export function StatusMark({ status, className }: { status: PortfolioStatus; className?: string }) {
  return <span aria-hidden data-testid={`mark-status-${status}`} className={cn(statusMarkVariants({ status }), className)} />
}

/** The legend: the four statuses in order, each its mark and its word. */
export function StatusLegend({ label, className }: { label: string; className?: string }) {
  return (
    <ul aria-label={label} data-testid="list-status-legend" className={cn("m-0 flex list-none flex-wrap gap-4 p-0 text-small text-im-ink-2", className)}>
      {PORTFOLIO_STATUSES.map((s) => (
        <li key={s} className="inline-flex items-center gap-1.5">
          <StatusMark status={s} />
          {STATUS_WORDS[s]}
        </li>
      ))}
    </ul>
  )
}
