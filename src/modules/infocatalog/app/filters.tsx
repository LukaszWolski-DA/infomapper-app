"use client";

// The filters (slice 40, S40-03; the prototype's layout B, iteration 5): under the search field one quiet line, "Filters ·
// {n} ▾" with the values ticked as plain text and "Clear"; "Filters" opens the four chips (Classification, Status,
// System, Gaps), each a pop-over with its values as check boxes and their live counts. Several values in one chip: any;
// different chips: all. The page asks the server for every change (`facets.ts` there); nothing here counts.

import { Popover } from "radix-ui";
import { useState } from "react";
import { buttonVariants } from "@/ui/components/button";
import { Check } from "@/ui/components/check";
import { filterChipVariants } from "@/ui/components/chip";
import { Input } from "@/ui/components/input";
import { MENU_CONTENT, MENU_HEAD } from "@/ui/components/menu";
import { cn } from "@/ui/lib/utils";
import type { FacetOption, FacetView, FilterLabel } from "../domain/facets";
import type { ConditionView } from "../domain/view";

/** A list longer than this gets "Find a value" (the prototype's). */
const FIND_FROM = 7;
export const NOTHING_TO_PICK = "Nothing to pick in these results.";
export const ANY_OF_THEM = "Ticked values: any of them";

/** "Filters · {n} ▾", the values ticked and the conditions as plain text (a "has no" orange, S40-04), "Clear". */
export function FiltersLine({
  open,
  labels,
  conditions,
  onToggle,
  onClear,
}: {
  open: boolean;
  labels: readonly FilterLabel[];
  conditions: readonly ConditionView[];
  onToggle: () => void;
  onClear: () => void;
}) {
  const n = labels.length + conditions.length;
  const parts = [
    ...labels.map((l) => ({ key: l.token, text: l.text, no: false })),
    ...conditions.map((c) => ({ key: c.token, text: c.label.charAt(0).toLowerCase() + c.label.slice(1), no: !c.has })),
  ];
  return (
    <div data-testid="line-catalog-filters" className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 max-[600px]:basis-full">
      <button type="button" data-testid="button-catalog-filters" aria-expanded={open} className={cn(buttonVariants({ variant: "quiet", size: "sm" }), "-ml-2 px-2")} onClick={onToggle}>
        Filters{n ? ` · ${n}` : ""} {open ? "▴" : "▾"}
      </button>
      {n > 0 && (
        <>
          <span data-testid="text-catalog-filters" className="min-w-0 text-[12.5px] text-im-ink-2 [overflow-wrap:anywhere]">
            {parts.map((p, i) => (
              <span key={p.key} className={cn(p.no && "text-im-warn")} data-no={p.no || undefined}>
                {i > 0 && <span className="text-im-ink-3"> · </span>}
                {p.text}
              </span>
            ))}
          </span>
          <button type="button" data-testid="button-catalog-filters-clear" className={cn(buttonVariants({ variant: "quiet", size: "sm" }), "px-2")} onClick={onClear}>
            Clear
          </button>
        </>
      )}
    </div>
  );
}

/** The four chips, while the filters are open. */
export function FacetChips({ facets, onToggle, onClearFacet }: { facets: readonly FacetView[]; onToggle: (token: string) => void; onClearFacet: (facet: FacetView) => void }) {
  return (
    <div data-testid="row-catalog-facets" className="flex flex-wrap items-center gap-1.5 pt-2">
      {facets.map((f) => (
        <FacetChip key={f.key} facet={f} onToggle={onToggle} onClear={() => onClearFacet(f)} />
      ))}
    </div>
  );
}

/** "Name", or "Name: v1, v2 +n" with what is ticked. */
const chipText = (f: FacetView): { name: string; values: string | null } => {
  const on = f.options.filter((o) => o.selected).map((o) => o.label);
  if (!on.length) return { name: f.label, values: null };
  return { name: f.label, values: on.length > 2 ? `${on.slice(0, 2).join(", ")} +${on.length - 2}` : on.join(", ") };
};

function FacetChip({ facet, onToggle, onClear }: { facet: FacetView; onToggle: (token: string) => void; onClear: () => void }) {
  const [find, setFind] = useState("");
  const { name, values } = chipText(facet);
  const ticked = facet.options.some((o) => o.selected);
  const shown = find.trim() ? facet.options.filter((o) => o.label.toLowerCase().includes(find.trim().toLowerCase())) : facet.options;
  // Status lists its values under what they are the status of
  const groups: [string | null, FacetOption[]][] = [];
  for (const o of shown) {
    const g = o.group ?? null;
    const last = groups.at(-1);
    if (last && last[0] === g) last[1].push(o);
    else {
      const same = groups.find((x) => x[0] === g);
      if (same) same[1].push(o);
      else groups.push([g, [o]]);
    }
  }
  return (
    <Popover.Root onOpenChange={(o) => !o && setFind("")}>
      <Popover.Trigger data-testid="button-catalog-facet" data-facet={facet.key} className={cn(filterChipVariants({ on: ticked }), "max-w-full")}>
        <span className="truncate">
          {name}
          {values && (
            <>
              : <b className="font-semibold">{values}</b>
            </>
          )}
        </span>
        <span aria-hidden>▾</span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="start" sideOffset={6} collisionPadding={8} data-testid="popover-catalog-facet" data-facet={facet.key} className={cn("z-50 w-[min(320px,calc(100vw-16px))] p-2", MENU_CONTENT)}>
          <h4 className={cn(MENU_HEAD, "px-1")}>{facet.label}</h4>
          {facet.options.length > FIND_FROM && (
            <Input size="sm" aria-label="Find a value" placeholder="Find a value" data-testid="input-facet-find" className="my-1" value={find} onChange={(e) => setFind(e.currentTarget.value)} />
          )}
          <div className="max-h-[300px] overflow-y-auto px-1">
            {facet.options.length === 0 ? (
              <p data-testid="text-facet-nothing" className="m-0 py-1.5 text-[12.5px] text-im-ink-3">
                {NOTHING_TO_PICK}
              </p>
            ) : (
              groups.map(([group, options]) => (
                <div key={group ?? "-"}>
                  {group && <div className="pt-1.5 text-[11.5px] text-im-ink-3">{group}</div>}
                  {options.map((o) => (
                    <Check
                      key={o.token}
                      data-testid="check-facet-value"
                      data-token={o.token}
                      checked={o.selected}
                      onChange={() => onToggle(o.token)}
                      className="justify-between gap-3"
                      label={
                        <span className="flex min-w-0 flex-1 items-baseline justify-between gap-3">
                          <span className="min-w-0 [overflow-wrap:anywhere]">{o.label}</span>
                          <b data-testid="text-facet-count" className="flex-none text-xs font-semibold text-im-ink-2">
                            {o.count.toLocaleString("en")}
                          </b>
                        </span>
                      }
                    />
                  ))}
                </div>
              ))
            )}
          </div>
          <div className="mt-1.5 flex items-center gap-2 border-t border-im-line px-1 pt-1.5 text-xs text-im-ink-3">
            <span className="flex-1">{ANY_OF_THEM}</span>
            {ticked && (
              <button type="button" data-testid="button-facet-clear" className={cn(buttonVariants({ variant: "quiet", size: "sm" }), "px-2")} onClick={onClear}>
                Clear
              </button>
            )}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
