"use client";

// Slice 49 (S49-03, LF-1, LF-2; T4): the left panel's tabs, one row filling the panel's width. Tabs that do not fit go
// into "More ▾" (the last ones first); the chosen tab always stands in the row. The tabs' natural widths come from a
// hidden measuring row and the row's width from the same ResizeObserver, never from a read during a commit (nothing
// beside the canvas reads layout in a commit, slice 6a); the rule is `tabsInRow` (`src/ui/tabs-fit.ts`). Keyboard as
// for tabs: ← → between the row's tabs (choosing them), Home and End. A tab chosen from "More ▾" takes its place in the
// row in place of the last one that fits. At the default 264 px all four of InfoMapper's and InfoCube's tabs fit (slice
// 37's promise): 4 px of padding a tab, 8 px of inset a side.
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/ui/components/dropdown-menu";
import { MENU_CONTENT, MENU_ITEM } from "@/ui/components/menu";
import { tabsListVariants, tabVariants } from "@/ui/components/tabs";
import { cn } from "@/ui/lib/utils";
import { tabsInRow } from "@/ui/tabs-fit";

export interface LeftTabSpec {
  readonly id: string;
  readonly name: string;
  readonly title?: string;
}

const GAP = 2; // `gap-0.5`
const TAB = cn(tabVariants({ density: "left" }));
const MORE = "More ▾";

export function LeftTabs({ tabs, chosen, onChoose }: { tabs: readonly LeftTabSpec[]; chosen: string; onChoose: (id: string) => void }) {
  const row = useRef<HTMLDivElement>(null);
  const measure = useRef<HTMLDivElement>(null);
  const [sizes, setSizes] = useState<{ room: number; widths: number[]; more: number } | null>(null);
  const names = tabs.map((t) => t.name).join("\u0000");

  useEffect(() => {
    const r = row.current, m = measure.current;
    if (!r || !m) return;
    const read = () => {
      const spans = [...m.children] as HTMLElement[];
      const widths = spans.slice(0, -1).map((s) => s.offsetWidth);
      const more = spans.at(-1)?.offsetWidth ?? 0;
      setSizes((was) => (was && was.room === r.clientWidth && was.more === more && was.widths.join() === widths.join() ? was : { room: r.clientWidth, widths, more }));
    };
    // read in the observer's callback, after the browser's own layout
    const ro = new ResizeObserver(read);
    ro.observe(r);
    ro.observe(m);
    return () => ro.disconnect();
  }, [names]);

  const chosenAt = tabs.findIndex((t) => t.id === chosen);
  const fit = sizes && sizes.widths.length === tabs.length ? tabsInRow(sizes.widths, sizes.room, chosenAt, sizes.more, GAP) : { shown: tabs.map((_, i) => i), hidden: [] };
  const shown = fit.shown.map((i) => tabs[i]!);
  const hidden = fit.hidden.map((i) => tabs[i]!);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const at = shown.findIndex((t) => t.id === chosen);
    const to =
      e.key === "ArrowRight" ? Math.min(shown.length - 1, at + 1) : e.key === "ArrowLeft" ? Math.max(0, at - 1) : e.key === "Home" ? 0 : e.key === "End" ? shown.length - 1 : -1;
    if (to < 0 || !(e.target instanceof HTMLElement) || e.target.getAttribute("role") !== "tab") return;
    e.preventDefault();
    onChoose(shown[to]!.id);
    row.current?.querySelector<HTMLElement>(`[data-testid="tab-${shown[to]!.id}"]`)?.focus();
  };

  return (
    <div className="relative px-2 pt-2">
      <div ref={row} className={tabsListVariants({ density: "left" })} role="tablist" aria-label="Browse" onKeyDown={onKey} data-testid="tabs-left">
        {shown.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={t.id === chosen}
            tabIndex={t.id === chosen ? 0 : -1}
            data-testid={`tab-${t.id}`}
            title={t.title}
            onClick={() => onChoose(t.id)}
            className={TAB}
          >
            {t.name}
          </button>
        ))}
        {hidden.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" className={cn(TAB, "flex-none")} title={`Also: ${hidden.map((t) => t.name).join(", ")}`} data-testid="button-tabs-more">
                {MORE}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className={cn(MENU_CONTENT, "min-w-[160px]")} data-testid="menu-tabs-more">
              {hidden.map((t) => (
                <DropdownMenuItem key={t.id} className={MENU_ITEM} title={t.title} onSelect={() => onChoose(t.id)} data-testid={`menu-item-tab-${t.id}`}>
                  {t.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      {/* the tabs' natural widths, measured once per set of names and on every resize; never seen */}
      <div ref={measure} aria-hidden className="pointer-events-none invisible absolute left-0 top-0 flex whitespace-nowrap">
        {tabs.map((t) => (
          <span key={t.id} className={cn(TAB, "flex-none")}>
            {t.name}
          </span>
        ))}
        <span className={cn(TAB, "flex-none")}>{MORE}</span>
      </div>
    </div>
  );
}
