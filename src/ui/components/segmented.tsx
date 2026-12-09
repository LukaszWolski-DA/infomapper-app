"use client"

// Slice 37 (S37-02, F2): pick one of two to four. `fields.tsx`' `Seg` (prototype .seg; slices 19 and 28) moved here with
// its props and its semantics unchanged: a `role="group"` of buttons with `aria-pressed` (the e2e specs read both and the
// group's test id; since slice 49 each button's `data-value` and the group's `data-slot`, read by `e2e/choose.ts`), named by `labelledBy` and described by `describedBy`; `columns={2}` lays the choices out in two
// columns. The look is the design system's (appendix B's `.im-seg`): the track on `hover`, 28 px with 24 px buttons,
// the chosen one white with a light shadow.
import { cn } from "@/ui/lib/utils"
import { useDensity } from "./density"

export const SEGMENTED_TRACK = "rounded-md bg-im-hover p-0.5 gap-0.5"
/**
 * Step 10 (Łukasz's step 9 finding, the prototype's .dseg): a track wider than its buttons (stretched by its parent, a
 * panel's column) is shared by them equally, their text centred (`flex-1`: a basis of 0, never narrower than its text,
 * which stays on one line); a track that is not hugs its buttons (`inline-flex`). In two columns the grid shares it.
 */
export const SEGMENTED_BUTTON =
  "min-w-fit flex-1 text-center min-h-6 whitespace-nowrap rounded-[6px] px-2.5 text-[12.5px] font-medium text-im-ink-2 outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-im-logical enabled:hover:text-im-ink disabled:cursor-not-allowed aria-pressed:bg-im-surface aria-pressed:text-im-ink aria-pressed:shadow-[0_1px_2px_rgba(22,32,48,0.12),0_0_0_1px_var(--im-line)]"

/**
 * The top bar's segmented switches (the layer, the notation; step 4, F15): the track without the gap and buttons 26 px in
 * the bar's own text, so each switch keeps its width; the chosen one as `SEGMENTED_BUTTON`'s.
 */
export const SEGMENTED_BAR_TRACK = "rounded-md bg-im-hover p-0.5"
export const SEGMENTED_BAR_BUTTON =
  "h-[26px] whitespace-nowrap rounded-[6px] px-2.5 text-im-ink-2 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-im-logical enabled:hover:text-im-ink aria-pressed:bg-im-surface aria-pressed:text-im-ink aria-pressed:shadow-[0_1px_2px_rgba(22,32,48,0.12),0_0_0_1px_var(--im-line)]"

export function Segmented<V extends string>({
  value,
  options,
  onChange,
  disabled,
  disabledValues,
  testId,
  columns,
  labelledBy,
  describedBy,
  ariaLabel,
  titles,
  className,
}: {
  value: V
  options: readonly (readonly [V, string])[]
  onChange: (v: V) => void
  disabled?: boolean
  /** Slice 42 (S42-03): the choices that cannot be picked (the others still can; the chosen one stays shown). */
  disabledValues?: readonly V[]
  testId?: string
  /** The choices in a grid of two columns (prototype .seg.g2, slice 19). */
  columns?: 2
  /** The group's name and description, by the ids of its label and hint (slice 28). */
  labelledBy?: string
  describedBy?: string
  /** Slice 49: the group's name where no label element names it (the top bar's new workspace's language). */
  ariaLabel?: string
  /** Slice 49 (T2): a choice's tooltip, e.g. the full name of a short label ("EN": "English"). */
  titles?: Partial<Record<V, string>>
  /** Layout only (margin, width). */
  className?: string
}) {
  // slice 49 (S49-02): in a details panel a segmented control fills the panel's width, its buttons sharing it equally
  const fill = useDensity() === "panel"
  const layout = columns === 2 ? "grid grid-cols-2" : fill ? "flex w-full" : "inline-flex"
  return (
    <div className={cn(layout, SEGMENTED_TRACK, className)} role="group" aria-labelledby={labelledBy} aria-label={ariaLabel} aria-describedby={describedBy} data-slot="segmented" data-testid={testId}>
      {options.map(([v, label]) => (
        <button
          key={v}
          type="button"
          aria-pressed={v === value}
          data-value={v}
          title={titles?.[v]}
          disabled={disabled || disabledValues?.includes(v)}
          onClick={() => v !== value && onChange(v)}
          className={SEGMENTED_BUTTON}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
