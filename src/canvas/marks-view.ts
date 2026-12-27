// The marks of the chat «Ask the agent» (slice 70, step 4): the elements of an answer stay, the canvas fades the rest, through
// the fade layer (`fade.ts`). The third owner of the fading beside Focus and the Changes view, and like them momentary and
// view state only: never saved, never a step to undo, off when the canvas is left. A store of its own, so marking never
// re-renders the canvas; `MarksDriver` (`Marks.tsx`) turns it into the request.

import type { Lit } from "@/domain/model/lit";
import { changesOn } from "./changes-view";
import { focusOn } from "./fade";
import { createValueStore } from "./value-store";

export interface Marks {
  readonly lit: Lit;
  /** A new set has a new number. */
  readonly n: number;
}
export const MARKS_CHIP = { text: "Marked by the agent", title: "Everything the agent's answer did not name is faded. Escape ends it." };

export const marksOn = createValueStore<Marks | null>(null);

let n = 0;
export const mark = (lit: Lit): void => marksOn.set({ lit, n: ++n });
export const unmark = (): void => marksOn.set(null);

// one owner of the fading at a time: turning any of the three on turns the others off
focusOn.subscribe(() => {
  if (focusOn.get()) unmark();
});
changesOn.subscribe(() => {
  if (changesOn.get()) unmark();
});
marksOn.subscribe(() => {
  if (!marksOn.get()) return;
  focusOn.set(false);
  changesOn.set(null);
});
