// Jumps in the browser's history (slice 47, D-98, A5). A jump ("Show on canvas", a model check line, a shown other end)
// is a history place even when it selects what is already selected, and its entry and the one it leaves carry their
// views, so Back returns to the view before the jump. `SelectionHistory` registers the recorder of the canvas it
// watches; the canvas calls it. Ordinary pans and zooms stay out of the history (D-38).

import type { Viewport } from "./geometry";
import type { Selection } from "./line-data";

export interface JumpRecorder {
  /** A jump on this canvas: the entry left keeps `from`; a new entry holds the selection and the view `to`. */
  jump: (sel: Selection, from: Viewport, to: Viewport) => void;
  /** Leaving this canvas by a jump to another: the entry left keeps the view it had. */
  leave: (from: Viewport) => void;
}

export const jumpRecorder: { current: JumpRecorder | null } = { current: null };
