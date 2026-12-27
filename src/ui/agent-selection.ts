// What is selected on this page's canvas and which cards it has, for the chat «Ask the agent» (slice 70): the canvas's panels, which know the model,
// say how to read it, how to select an element there and how to mark some; the page's reporter (`main-window.tsx`) uses it,
// only where agents may read at all.

import type { SubjectElement } from "@/domain/chat/subject";

export interface CanvasForAgent {
  readonly selected: readonly SubjectElement[];
  readonly cards: readonly SubjectElement[];
}
export interface AgentCanvas {
  readonly now: () => CanvasForAgent;
  /** Selects it and brings it into view, or shows it in the details panel when it is not on this canvas. */
  readonly select: (element: SubjectElement) => "shown" | "gone";
  /** Fades everything else; answers how many are on this canvas. Nothing is marked with none. */
  readonly mark: (elements: readonly SubjectElement[]) => number;
}
const NOTHING: CanvasForAgent = { selected: [], cards: [] };

let canvas: AgentCanvas | null = null;
const listeners = new Set<() => void>();

export const agentSelection = {
  now: (): CanvasForAgent => canvas?.now() ?? NOTHING,
  /** The page's canvas; null on a page without one. */
  canvas: (): AgentCanvas | null => canvas,
  /** The canvas's page gives itself, again after every change; the answer takes it away. */
  offer(next: AgentCanvas): () => void {
    canvas = next;
    for (const l of listeners) l();
    return () => {
      if (canvas !== next) return;
      canvas = null;
      for (const l of listeners) l();
    };
  },
  onChange(heard: () => void): () => void {
    listeners.add(heard);
    return () => listeners.delete(heard);
  },
};
