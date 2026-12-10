// Slice 49 (B9): the browser's Back and Forward never add a step to the details panel's ‹ › history. `SelectionHistory`
// marks the selection a traversal applies; the panel's recorder takes the mark when it sees that selection and records
// nothing. A mark the recorder does not meet within a second (a traversal that changed nothing) is dropped.

import type { Selection } from "./line-data";

let mark: { key: string; at: number } | null = null;
const MARK_MS = 1000;

export const selectionOrigin = {
  /** A traversal of the browser's history is about to select `sel`. */
  fromHistory(sel: Selection): void {
    mark = { key: JSON.stringify(sel ?? null), at: Date.now() };
  },
  /** Whether `sel`, just seen, came from a traversal; the mark is used up either way. */
  takeFromHistory(sel: Selection): boolean {
    const m = mark;
    mark = null;
    return !!m && Date.now() - m.at < MARK_MS && m.key === JSON.stringify(sel ?? null);
  },
};
