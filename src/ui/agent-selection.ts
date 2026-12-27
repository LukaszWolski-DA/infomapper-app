// What is selected on this page's canvas and which cards it has, for the chat «Ask the agent» (slice 70): the canvas's panels, which know the model,
// say how to read it; the page's reporter (`main-window.tsx`) reads it, only where agents may read at all.

import type { SubjectElement } from "@/domain/chat/subject";

export interface CanvasForAgent {
  readonly selected: readonly SubjectElement[];
  readonly cards: readonly SubjectElement[];
}
const NOTHING: CanvasForAgent = { selected: [], cards: [] };

let read: () => CanvasForAgent = () => NOTHING;
const listeners = new Set<() => void>();

export const agentSelection = {
  now: (): CanvasForAgent => read(),
  /** The canvas's page gives its reading, again after every change; the answer takes it away. */
  offer(next: () => CanvasForAgent): () => void {
    read = next;
    for (const l of listeners) l();
    return () => {
      if (read !== next) return;
      read = () => NOTHING;
      for (const l of listeners) l();
    };
  },
  onChange(heard: () => void): () => void {
    listeners.add(heard);
    return () => listeners.delete(heard);
  },
};
