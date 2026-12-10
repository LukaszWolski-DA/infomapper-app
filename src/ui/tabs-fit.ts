// Slice 49 (S49-03, LF-1, LF-2): which of the left panel's tabs stand in its one row and which go into "More ▾". The tabs
// keep their order; the chosen one always stands in the row, in place of the last that would. Pure, so its rule is
// tested (`tabs-fit.test.ts`); the widths come from a ResizeObserver, never from a read during a commit.

export interface TabsFit {
  /** The tabs in the row, by index, in order. */
  readonly shown: readonly number[];
  /** The tabs in "More ▾", by index, in order (empty: no "More"). */
  readonly hidden: readonly number[];
}

/**
 * `widths`: each tab's natural width; `room`: the row's width; `chosen`: the chosen tab's index; `more`: the width of
 * "More ▾"; `gap`: the room between two buttons of the row.
 */
export function tabsInRow(widths: readonly number[], room: number, chosen: number, more: number, gap: number): TabsFit {
  const all = widths.map((_, i) => i);
  const total = widths.reduce((s, w) => s + w, 0) + gap * Math.max(0, widths.length - 1);
  if (total <= room) return { shown: all, hidden: [] };
  const space = room - more - gap;
  const shown: number[] = [];
  let used = 0;
  for (const i of all) {
    const w = widths[i]! + (shown.length ? gap : 0);
    if (used + w > space) break;
    shown.push(i);
    used += w;
  }
  if (chosen >= 0 && chosen < widths.length && !shown.includes(chosen)) {
    // the chosen tab takes the place of the last ones until it fits; at least it alone stands in the row
    while (shown.length && used + gap + widths[chosen]! > space) used -= widths[shown.pop()!]! + (shown.length ? gap : 0);
    shown.push(chosen);
    shown.sort((a, b) => a - b);
  }
  return { shown, hidden: all.filter((i) => !shown.includes(i)) };
}

/** The key the chosen tab is remembered under in this browser (T4). */
export const LEFT_TAB_KEY = "infomapper:left-tab";
