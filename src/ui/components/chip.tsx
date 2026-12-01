// Slice 37 (S37-02): the chip, a mark (never a button unless it says so). 22 px, radius 4, in a tone that means
// something: `neutral`, `pii` (warn: personal data), `ok` (mapping: approved), `req` (requirement), `src` (physical: a
// source), `sel` (the accent: selected). The filter chip is a button: 28 px, a pill, `on` in the accent.
import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/ui/lib/utils"

export const chipVariants = cva("inline-flex h-[22px] items-center gap-1 whitespace-nowrap rounded-sm px-2 text-small font-medium", {
  variants: {
    tone: {
      neutral: "bg-im-hover text-im-ink-2",
      pii: "bg-im-warn-soft text-im-warn",
      ok: "bg-im-map-soft text-im-map",
      req: "bg-im-req-soft text-im-req",
      src: "bg-im-physical-soft text-im-physical",
      sel: "bg-im-logical-soft text-im-logical",
    },
  },
  defaultVariants: { tone: "neutral" },
})

export const filterChipVariants = cva(
  "inline-flex h-control-sm items-center gap-1 whitespace-nowrap rounded-full border px-3 text-small font-medium outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-im-logical disabled:cursor-not-allowed disabled:opacity-45",
  {
    variants: {
      on: {
        true: "",
        false: "border-im-line bg-im-surface text-im-ink-2 enabled:hover:bg-im-hover",
      },
      // what an `on` chip stands for: the accent, or the physical side (a source column's classifications, slice 7c)
      tone: { logical: "", physical: "" },
    },
    compoundVariants: [
      { on: true, tone: "logical", class: "border-im-logical bg-im-logical-soft text-im-logical" },
      { on: true, tone: "physical", class: "border-im-physical bg-im-physical-soft text-im-physical" },
    ],
    defaultVariants: { on: false, tone: "logical" },
  },
)

/**
 * An object's name inside a sentence that opens it (an attribute's entity, a table's source system, an aggregate's base):
 * a chip that is a button, 24 px tall for its target (S37-03) while its line keeps its height (the negative margin).
 */
export const linkChipVariants = cva(
  "-my-[3px] inline-flex min-h-target items-center rounded-sm px-1.5 align-baseline outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-im-logical",
  {
    variants: {
      tone: {
        logical: "bg-im-logical-soft text-im-logical hover:brightness-95",
        physical: "bg-im-physical-soft text-im-physical hover:brightness-95",
        neutral: "bg-im-surface text-im-ink shadow-[inset_0_0_0_1px_var(--im-line)] hover:bg-im-hover",
      },
    },
    defaultVariants: { tone: "logical" },
  },
)

/**
 * Slice 40 (S40-04; the prototype's `.pf-cond`): a condition, a chip of two buttons, its text (which changes it) and ✕
 * (which removes it). Green with its edge for "has", orange for "has no"; 30 px tall, at most 420 px wide, radius 6.
 */
export const conditionChipVariants = cva("inline-flex h-[30px] max-w-[min(420px,100%)] items-stretch overflow-hidden rounded-[6px] border text-small font-medium", {
  variants: {
    has: {
      true: "border-im-map bg-im-map-soft text-im-map",
      false: "border-im-warn bg-im-warn-soft text-im-warn",
    },
  },
  defaultVariants: { has: true },
})
/** The condition's text: a button that opens it for a change. */
export const CONDITION_EDIT =
  "min-w-0 truncate px-2.5 text-left outline-none hover:brightness-95 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-im-logical"
/** The condition's ✕: a button that removes it, with an edge on its left (`.x`). */
export const CONDITION_REMOVE =
  "inline-grid min-w-target flex-none place-items-center border-l border-current/30 px-1.5 outline-none hover:brightness-95 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-im-logical"
/** "+ Condition" (`.pf-fc.add`): the filter chip with a dashed edge in the accent. */
export const ADD_CONDITION =
  "inline-flex h-control-sm items-center gap-1 whitespace-nowrap rounded-full border border-dashed border-im-logical bg-im-surface px-3 text-small font-medium text-im-logical outline-none hover:bg-im-logical-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-im-logical"

/**
 * Slice 42 (S42-04, S42-05): a tag "#Tag" that does something (the drawer's searches for it, the entry dialog's adds it to
 * the Tags field): the neutral chip as a button, 24 px for its target, a long tag wrapping inside it.
 */
export const TAG_CHIP =
  "inline-flex min-h-target max-w-full items-center rounded-sm bg-im-hover px-2 text-left text-small font-medium text-im-ink-2 [overflow-wrap:anywhere] outline-none enabled:hover:bg-im-logical-soft enabled:hover:text-im-logical focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-im-logical disabled:opacity-45"

function Chip({ className, tone, ...props }: React.ComponentProps<"span"> & VariantProps<typeof chipVariants>) {
  return <span data-slot="chip" className={cn(chipVariants({ tone }), className)} {...props} />
}

export { Chip }
