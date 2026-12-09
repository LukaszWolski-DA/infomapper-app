// The help page's state (slice 48, step 3a; S48-03): which topic is open, or none. Opening pushes one history entry of its
// own, without a URL (as a selection does, D-38), so the browser's Back closes the help and leaves the page behind as it
// was; "← Back to work" and Esc step back the same way, and Forward onto that entry opens the help again. A traversal that
// only opens or closes the help is no place of the canvas: `helpHistory.skipKey` tells the canvas's history to leave its
// selection and view alone (`SelectionHistory`). While the help is open no key reaches the app behind (Esc closes the
// help, never the canvas's selection; Ctrl+Z, Delete and the canvas's keys wait): the listener is registered when this
// module loads, before any of the page's own.

import { FIRST_HELP_TOPIC } from "@/domain/help/topics";
import { navigationApi } from "./history-places";

type State = { topic: string | null };
let state: State = { topic: null };
const listeners = new Set<() => void>();
const set = (next: State) => {
  state = next;
  for (const l of listeners) l();
};

/** The history entry the help pushed, its index, and the last topic shown (Forward onto the entry shows it again). */
let entry: { key: string; index: number; topic: string } | null = null;

/** A traversal the help caused or answered: the canvas's history does not apply the place of the entry it lands on. */
export const helpHistory: { skipKey: string | null } = { skipKey: null };

export const helpState = (): State => state;
export const subscribeHelp = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Opens the help on a topic (the first, "Organizations and workspaces", without one), or shows another topic. */
export function openHelp(topic: string = FIRST_HELP_TOPIC): void {
  if (state.topic === null) {
    const nav = navigationApi();
    window.history.pushState(null, "");
    const current = nav?.currentEntry;
    entry = current ? { key: current.key, index: current.index, topic } : null;
  } else if (entry) {
    entry.topic = topic;
  }
  set({ topic });
}

/** Closes the help: a step back off its own entry, else (no Navigation API, or the entry is gone) at once. */
export function closeHelp(): void {
  if (state.topic === null) return;
  const nav = navigationApi();
  if (entry && nav?.currentEntry?.key === entry.key && nav.canGoBack) {
    window.history.back();
    return;
  }
  set({ topic: null });
}

function onPop(): void {
  const nav = navigationApi();
  const current = nav?.currentEntry;
  if (!entry || !current) {
    if (state.topic !== null) set({ topic: null });
    return;
  }
  if (current.key === entry.key) {
    // Forward onto the help's entry: the help again, the page behind as it is
    helpHistory.skipKey = current.key;
    if (state.topic === null) set({ topic: entry.topic });
    return;
  }
  if (state.topic === null) return;
  // leaving the help: one step back lands where the help was opened, as it was; any other step is the page's own
  if (current.index === entry.index - 1) helpHistory.skipKey = current.key;
  set({ topic: null });
}

function onKey(e: KeyboardEvent): void {
  if (state.topic === null) return;
  // the help's own keys only: nothing reaches the page behind
  e.stopImmediatePropagation();
  if (e.key === "Escape") {
    e.preventDefault();
    closeHelp();
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("popstate", onPop, true);
  window.addEventListener("keydown", onKey, true);
}
