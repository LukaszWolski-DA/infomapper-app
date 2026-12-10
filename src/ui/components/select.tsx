"use client";

// Slice 49 (S49-01, step 2a; AD-47): the drop-down. The design system's own list in place of the operating system's:
// a trigger that looks as the field did (slice 37's `md` 32 px, `sm` 28 px, `bar` 30 px), and on click a pop-over list
// (radius 12, a hairline, `shadow-pop`) with the chosen option ticked, optional groups, an optional colour dot and an
// optional one-line description per option, and a search field from `SEARCH_FROM` options. It follows the WAI combobox
// pattern with a popup list box: the trigger is a `<button role="combobox">` (a `<label htmlFor>` names it), the list a
// `role="listbox"` whose active option is `aria-activedescendant` of the element holding the focus (the search field,
// else the list). Keys: ↑ ↓, Home/End (without search), Enter, Esc (back to the trigger), Tab (closes), a typed letter
// jumps (without search). Choosing calls `onValueChange` only when the value changes, as the native `change` did, so
// every caller's write, undo and rights check stay as they were. The trigger carries `data-value` (the chosen value), so
// a test reads it without opening the list (`e2e/choose.ts`). While the list is open no key reaches the canvas, a panel
// or a dialog behind it (the window, capture phase), and a click outside only closes it: a transparent catcher under the
// list takes it (step 2b). The pop-over is not Radix's modal one: that hides and locks everything outside it on open and
// releases it on close, and on a dense canvas releasing it restyled the page, about 160 ms of the main thread for one
// choice in the Changes bar (S7B-16-changes, 9 December 2026).
// The list lies above every layer of the app, dialogs included (`z-[101]` over its catcher's `z-[100]`; the highest
// dialog is `z-[90]`).
// Outside `src/ui` and inside it, a native `<select>` is refused by the guard (tests/control-style-guard.test.ts).
import * as React from "react"
import { Popover } from "radix-ui"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/ui/lib/utils"
import { FIELD_LOOK } from "./input"
import { MENU_CONTENT } from "./menu"
import { pickNorm } from "@/ui/pick"
import { useDensity } from "./density"

/** A list this long or longer gets a search field (Łukasz, 8 December 2026: "wyszukiwanie w długich listach"). */
export const SEARCH_FROM = 10

/** The words of the list (English, as the rest of InfoMapper's controls). */
export const SELECT_TEXTS = {
  search: "Search",
  none: "No match",
} as const

export interface SelectOption {
  readonly value: string
  readonly label: string
  /** Slice 49 (Łukasz, 9 December 2026): shown after the label in grey and never searched, e.g. a column's type. */
  readonly detail?: string
  /** One line under the label (slice 49 step 2b: stereotypes, roles, data types). */
  readonly description?: string
  /** A colour square before the label (concepts). */
  readonly dot?: string
  readonly disabled?: boolean
  /** The browser's tooltip on the option (e.g. a stereotype's definition). */
  readonly title?: string
}

export interface SelectGroup {
  readonly label: string
  readonly options: readonly SelectOption[]
}

export type SelectItems = readonly (SelectOption | SelectGroup)[]

const isGroup = (x: SelectOption | SelectGroup): x is SelectGroup => "options" in x

/** The options in order, each with its group's label (pure, tested). */
export function flatOptions(items: SelectItems): { option: SelectOption; group: string }[] {
  const out: { option: SelectOption; group: string }[] = []
  for (const x of items) {
    if (isGroup(x)) for (const o of x.options) out.push({ option: o, group: x.label })
    else out.push({ option: x, group: "" })
  }
  return out
}

/**
 * What a search asks for (Łukasz, 9 December 2026): the options' own names only, never a group's name; in a list with
 * groups a dot searches within a group, the part before it in the group's name and the part after it in the option's
 * ("customers." every column of customers, "customers.em" those of them with "em"). Case and extra spaces are ignored.
 */
export function searchOf(query: string, grouped: boolean): { group: string | null; option: string } {
  const q = pickNorm(query)
  const dot = grouped ? q.indexOf(".") : -1
  if (dot < 0) return { group: null, option: q }
  return { group: q.slice(0, dot).trim(), option: q.slice(dot + 1).trim() }
}

/** The options a search shows (pure, tested). */
export function filterOptions(items: SelectItems, query: string): { option: SelectOption; group: string }[] {
  const all = flatOptions(items)
  const s = searchOf(query, items.some(isGroup))
  if (!s.option && s.group === null) return all
  return all.filter(({ option, group }) => (s.group === null || pickNorm(group).includes(s.group)) && pickNorm(option.label).includes(s.option))
}

/** The option a typed prefix jumps to: the first enabled one whose label starts with it, from the active one on. */
export function typedMatch(labels: readonly { label: string; disabled?: boolean }[], typed: string, from: number): number {
  const t = typed.toLowerCase()
  const n = labels.length
  for (let k = 0; k < n; k++) {
    const i = (from + k) % n
    const l = labels[i]!
    if (!l.disabled && l.label.toLowerCase().startsWith(t)) return i
  }
  return -1
}

/** The next enabled option from `at` in direction `step`, staying at the ends. */
export function stepEnabled(options: readonly { disabled?: boolean }[], at: number, step: 1 | -1): number {
  for (let i = at + step; i >= 0 && i < options.length; i += step) if (!options[i]!.disabled) return i
  return at
}

export const selectVariants = cva(`${FIELD_LOOK} inline-flex cursor-pointer items-center gap-1.5 pl-2 pr-1 text-left`, {
  variants: {
    size: {
      md: "h-control-md text-body",
      sm: "h-control-sm text-[12.5px]",
      bar: "h-control-bar text-small",
    },
  },
  defaultVariants: { size: "md" },
})

const CHEVRON = (
  <svg viewBox="0 0 16 16" aria-hidden className="size-4 flex-none fill-none stroke-im-ink-3 stroke-[1.6] [stroke-linecap:round] [stroke-linejoin:round]">
    <path d="M4.5 6.5l3.5 3.5 3.5-3.5" />
  </svg>
)

const TICK = (
  <svg viewBox="0 0 16 16" aria-hidden className="size-3.5 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
)

// `inline-block`: inside the list's inline wrapper an inline span has no size and drew nothing (Łukasz's check, step 4)
const Dot = ({ color }: { color: string }) => <span aria-hidden data-testid="select-dot" className="inline-block size-2 flex-none rounded-[2px]" style={{ background: color }} />

/** At most this many options size an inline trigger (`fit`) to its widest one, as a native select did. */
const FIT_MAX = 60

type DataAttributes = { [key: `data-${string}`]: string | number | boolean | undefined }

export type SelectProps = VariantProps<typeof selectVariants> &
  DataAttributes & {
    value: string
    onValueChange: (value: string) => void
    options: SelectItems
    /** Shown in the trigger while the value is none of the options (a picker's "Choose …"). */
    placeholder?: string
    disabled?: boolean
    id?: string
    className?: string
    title?: string
    /** Size the trigger to its widest option, as a native select did (inline drop-downs). */
    fit?: boolean
    "aria-label"?: string
    "aria-labelledby"?: string
    "aria-describedby"?: string
    onKeyDown?: React.KeyboardEventHandler<HTMLButtonElement>
  }

function Select({ value, onValueChange, options, placeholder, disabled, id, className, size, title, fit, onKeyDown, ...rest }: SelectProps) {
  const ownId = React.useId()
  const triggerId = id ?? `sel-${ownId}`
  const listId = `${triggerId}-list`
  const [open, setOpen] = React.useState(false)
  // step 3: a details panel draws its drop-downs at 28 px (`sm`) unless the field asks for a size of its own
  const density = useDensity()
  const shownSize = size ?? (density === "panel" ? "sm" : "md")
  const all = React.useMemo(() => flatOptions(options), [options])
  const chosen = all.find((x) => x.option.value === value)?.option
  const { "aria-label": ariaLabel, "aria-labelledby": labelledBy, "aria-describedby": describedBy, ...data } = rest
  const sized = fit && all.length <= FIT_MAX
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        id={triggerId}
        disabled={disabled}
        title={title}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={ariaLabel}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        data-slot="select"
        data-value={value}
        data-label={chosen?.label ?? ""}
        {...data}
        className={cn(selectVariants({ size: shownSize }), open && "border-im-logical ring-3 ring-im-logical-soft", className)}
        onKeyDown={(e) => {
          onKeyDown?.(e)
          if (e.defaultPrevented) return
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            // the arrows open the list and do nothing else (the canvas would nudge its selected cards)
            e.preventDefault()
            e.stopPropagation()
            setOpen(true)
          }
        }}
      >
        {chosen?.dot && <Dot color={chosen.dot} />}
        {sized ? (
          // the widest option sizes the trigger; only the chosen one is seen
          <span className="grid min-w-0 flex-1">
            {all.map(({ option }) => (
              <span
                key={option.value}
                aria-hidden={option !== chosen || undefined}
                className={cn("col-start-1 row-start-1 truncate", option !== chosen && "invisible")}
              >
                {option.label}
              </span>
            ))}
            {!chosen && <span className="col-start-1 row-start-1 truncate">{placeholder ?? ""}</span>}
          </span>
        ) : (
          <span className="min-w-0 flex-1 truncate">
            {chosen ? chosen.label : (placeholder ?? "")}
            {chosen?.detail && <span className="ml-2 text-im-ink-3">{chosen.detail}</span>}
          </span>
        )}
        {CHEVRON}
      </Popover.Trigger>
      <Popover.Portal>
        {open && (
          <div>
            {/* the click outside: it closes the list and reaches nothing under it (as the browser's own list did) */}
            <div
              aria-hidden
              data-testid="select-catcher"
              // `pointer-events-auto`: under a modal dialog the body takes no pointer events, and the catcher must
              className="pointer-events-auto fixed inset-0 z-[100]"
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => e.stopPropagation()}
              onContextMenu={(e) => e.preventDefault()}
            />
          <SelectList
            listId={listId}
            triggerId={triggerId}
            items={options}
            value={value}
            onChoose={(v) => {
              setOpen(false)
              if (v !== value) onValueChange(v)
            }}
            onClose={() => setOpen(false)}
          />
          </div>
        )}
      </Popover.Portal>
    </Popover.Root>
  )
}

function SelectList({
  listId,
  triggerId,
  items,
  value,
  onChoose,
  onClose,
}: {
  listId: string
  triggerId: string
  items: SelectItems
  value: string
  onChoose: (value: string) => void
  onClose: () => void
}) {
  const search = flatOptions(items).length >= SEARCH_FROM
  // a list whose options carry a line under them is wider, so the lines read as one or two lines, not five
  const described = flatOptions(items).some((x) => x.option.description)
  const [query, setQuery] = React.useState("")
  const shown = React.useMemo(() => filterOptions(items, query), [items, query])
  const firstActive = () => {
    const i = shown.findIndex((x) => x.option.value === value && !x.option.disabled)
    return i >= 0 ? i : shown.findIndex((x) => !x.option.disabled)
  }
  const [active, setActive] = React.useState(firstActive)
  const listRef = React.useRef<HTMLUListElement>(null)
  const typed = React.useRef({ text: "", at: 0 })
  React.useEffect(() => setActive(firstActive()), [query]) // eslint-disable-line react-hooks/exhaustive-deps
  // the active option stays in view (read when it changes, in an effect: never in a commit)
  React.useEffect(() => {
    if (active < 0) return
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" })
  }, [active])
  // a press on the catcher closes the list and reaches nothing else: stopped at the window in the capture phase, before
  // a dialog's own "outside" listener (Radix, on the document) would close the dialog too
  React.useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest('[data-testid="select-catcher"]')) return
      e.stopImmediatePropagation()
      e.preventDefault()
      onClose()
    }
    window.addEventListener("pointerdown", onDown, true)
    return () => window.removeEventListener("pointerdown", onDown, true)
  }, [onClose])
  // no key reaches the canvas, a panel or a dialog behind the list while it is open; Esc closes the list only
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      e.stopImmediatePropagation()
      e.preventDefault()
      onClose()
    }
    window.addEventListener("keydown", onKey, true)
    return () => window.removeEventListener("keydown", onKey, true)
  }, [onClose])
  const optionId = (i: number) => `${listId}-${i}`
  const onKey = (e: React.KeyboardEvent) => {
    e.stopPropagation()
    const opts = shown.map((x) => x.option)
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault()
      setActive((a) => (a < 0 ? opts.findIndex((o) => !o.disabled) : stepEnabled(opts, a, e.key === "ArrowDown" ? 1 : -1)))
    } else if ((e.key === "Home" || e.key === "End") && !search) {
      e.preventDefault()
      setActive(e.key === "Home" ? stepEnabled(opts, -1, 1) : stepEnabled(opts, opts.length, -1))
    } else if (e.key === "Enter") {
      e.preventDefault()
      const o = opts[active]
      if (o && !o.disabled) onChoose(o.value)
    } else if (e.key === "Tab") {
      e.preventDefault()
      onClose()
    } else if (!search && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault()
      const now = Date.now()
      const t = typed.current
      t.text = now - t.at > 700 ? e.key : t.text + e.key
      t.at = now
      const i = typedMatch(opts, t.text, t.text.length > 1 ? Math.max(active, 0) : active + 1)
      if (i >= 0) setActive(i)
    }
  }
  const q = searchOf(query, items.some(isGroup)).option
  const mark = (label: string) => {
    if (!q) return label
    const at = pickNorm(label).indexOf(q)
    // pickNorm folds spaces: mark only where the label itself holds the query
    const i = label.toLowerCase().indexOf(q)
    if (at < 0 || i < 0) return label
    return (
      <>
        {label.slice(0, i)}
        <mark className="rounded-[2px] bg-im-logical-soft text-inherit">{label.slice(i, i + q.length)}</mark>
        {label.slice(i + q.length)}
      </>
    )
  }
  let lastGroup = ""
  return (
    <Popover.Content
      align="start"
      side="bottom"
      sideOffset={4}
      collisionPadding={8}
      data-testid="select-list"
      className={cn(
        MENU_CONTENT,
        "z-[101] flex max-h-[min(340px,var(--radix-popover-content-available-height))] w-[var(--radix-popover-trigger-width)] min-w-[200px] max-w-[min(480px,calc(100vw-16px))] flex-col",
        described && "min-w-[280px]",
      )}
      onOpenAutoFocus={(e) => {
        e.preventDefault()
        const el = search ? listRef.current?.parentElement?.querySelector<HTMLInputElement>("input") : listRef.current
        el?.focus({ preventScroll: true })
      }}
      onKeyDown={onKey}
    >
      {search && (
        <div className="relative m-0.5 mb-1 flex-none">
          <svg viewBox="0 0 16 16" aria-hidden className="pointer-events-none absolute left-2 top-1.5 size-4 fill-none stroke-im-ink-3 stroke-[1.6]">
            <circle cx="7" cy="7" r="4.5" />
            <path d="M10.5 10.5l3 3" />
          </svg>
          <input
            type="text"
            role="combobox"
            aria-expanded
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={active >= 0 ? optionId(active) : undefined}
            aria-label={SELECT_TEXTS.search}
            placeholder={SELECT_TEXTS.search}
            data-testid="select-search"
            value={query}
            onChange={(e) => setQuery(e.currentTarget.value)}
            className={cn(FIELD_LOOK, "h-control-sm pl-7 pr-2 text-[12.5px]")}
          />
        </div>
      )}
      <ul
        ref={listRef}
        id={listId}
        role="listbox"
        aria-labelledby={triggerId}
        tabIndex={search ? -1 : 0}
        aria-activedescendant={!search && active >= 0 ? optionId(active) : undefined}
        className="min-h-0 flex-auto overflow-auto outline-none"
      >
        {shown.length === 0 && <li className="px-2 py-2 text-small text-im-ink-3">{SELECT_TEXTS.none}</li>}
        {shown.map(({ option, group }, i) => {
          const head = group && group !== lastGroup ? group : ""
          if (group) lastGroup = group
          const sel = option.value === value
          return (
            <React.Fragment key={`${group}\u0000${option.value}`}>
              {head && (
                <li role="presentation" className="truncate px-2 pb-0.5 pt-2 text-small font-medium text-im-ink-3">
                  {head}
                </li>
              )}
              <li
                id={optionId(i)}
                role="option"
                aria-selected={sel}
                aria-disabled={option.disabled || undefined}
                data-index={i}
                data-value={option.value}
                data-label={option.label}
                data-group={group || undefined}
                data-description={option.description || undefined}
                data-active={i === active || undefined}
                data-testid="select-option"
                title={option.title}
                className={cn(
                  "flex min-h-control-sm cursor-pointer items-start gap-2 rounded-md px-2 py-[5px]",
                  i === active && "bg-im-hover",
                  option.disabled && "cursor-default opacity-45",
                )}
                onMouseDown={(e) => e.preventDefault()}
                onPointerMove={() => !option.disabled && i !== active && setActive(i)}
                onClick={() => !option.disabled && onChoose(option.value)}
              >
                <span className={cn("grid h-5 w-4 flex-none place-items-center text-im-logical", !sel && "invisible")}>{TICK}</span>
                {option.dot && (
                  <span className="mt-1.5 flex flex-none">
                    <Dot color={option.dot} />
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className={cn("block truncate leading-5", sel && "font-medium")}>
                    {mark(option.label)}
                    {option.detail && <span className="ml-2 font-normal text-im-ink-3">{option.detail}</span>}
                  </span>
                  {option.description && <span className="block text-small text-im-ink-3">{option.description}</span>}
                </span>
              </li>
            </React.Fragment>
          )
        })}
      </ul>
    </Popover.Content>
  )
}

export { Select }
