// Back in the details panel (slice 49, AC-5, D-103 as proposed, Q8, B9): the details panel's ‹ and › step through the
// objects selected before, across canvases. The rules here are pure: what a step is, recording one, which step ‹ or ›
// goes to (the deleted ones skipped), the tooltips and the browser's storage (per workspace and person, never sent to
// the server). The panel's hook (`src/app/_panels/panel-back.tsx`) reads the page and acts.

/**
 * What a step selects, the same on every canvas: a model element (a card or a row is recorded as its entity, table,
 * attribute or column), a mapping, a relationship, a requirement, a label, a module's object, or a frame or a note,
 * which belong to their canvas.
 */
export type BackTarget =
  | { t: "entity" | "attribute" | "table" | "column" | "system" | "map" | "rel" | "req" | "label" | "frame" | "note"; id: string }
  | { t: "ext"; kind: string; id: string };

export interface BackStep {
  /** The canvas it was last selected on. */
  canvasId: string;
  target: BackTarget;
  /** The name when it was selected: the tooltip's when the page cannot name it now (a frame on another canvas). */
  name: string;
}

export interface BackState {
  list: BackStep[];
  /** The step shown now; -1 with an empty list. */
  index: number;
}

export const PANEL_BACK_MAX = 50;
export const EMPTY_BACK: BackState = { list: [], index: -1 };

/** The browser's storage key: per workspace and signed-in person. */
export const panelBackKey = (workspaceId: string, userId: string): string => `infomapper:panel-back:${workspaceId}:${userId}`;

export const sameTarget = (a: BackTarget, b: BackTarget): boolean =>
  a.t === b.t && a.id === b.id && (a.t !== "ext" || (b.t === "ext" && a.kind === b.kind));

/**
 * A selection recorded: the same object as the step shown now is no new step (seen on another canvas, the step takes
 * that canvas and name); else the steps after the one shown go, the new one is added, and the oldest beyond 50 drop.
 */
export function recordStep(state: BackState, step: BackStep): BackState {
  const current = state.list[state.index];
  if (current && sameTarget(current.target, step.target)) {
    if (current.canvasId === step.canvasId && current.name === step.name) return state;
    const list = state.list.slice();
    list[state.index] = step;
    return { list, index: state.index };
  }
  const list = [...state.list.slice(0, state.index + 1), step].slice(-PANEL_BACK_MAX);
  return { list, index: list.length - 1 };
}

/** The index ‹ (-1) or › (+1) goes to: the nearest step that still exists, or null when there is nowhere to go. */
export function stepTo(state: BackState, dir: -1 | 1, alive: (step: BackStep) => boolean): number | null {
  for (let i = state.index + dir; i >= 0 && i < state.list.length; i += dir) if (alive(state.list[i]!)) return i;
  return null;
}

export const BACK_TEXTS = {
  back: (name: string, canvas: string | null) => `Back to ${name}${canvas ? ` (on ${canvas})` : ""}`,
  forward: (name: string, canvas: string | null) => `Forward to ${name}${canvas ? ` (on ${canvas})` : ""}`,
  noBack: "Back: nothing selected before",
  noForward: "Forward: nothing to go forward to",
};

const TARGET_KINDS = new Set(["entity", "attribute", "table", "column", "system", "map", "rel", "req", "label", "frame", "note", "ext"]);

const isStep = (x: unknown): x is BackStep => {
  if (!x || typeof x !== "object") return false;
  const s = x as Record<string, unknown>;
  const t = s.target as Record<string, unknown> | undefined;
  return (
    typeof s.canvasId === "string" &&
    typeof s.name === "string" &&
    !!t &&
    typeof t.t === "string" &&
    TARGET_KINDS.has(t.t) &&
    typeof t.id === "string" &&
    (t.t !== "ext" || typeof t.kind === "string")
  );
};

/** What the browser kept, read defensively: anything else is an empty history. */
export function parseBackState(raw: string | null | undefined): BackState {
  if (!raw) return EMPTY_BACK;
  try {
    const v = JSON.parse(raw) as { list?: unknown; index?: unknown };
    if (!Array.isArray(v.list) || typeof v.index !== "number") return EMPTY_BACK;
    const list = v.list.filter(isStep).slice(-PANEL_BACK_MAX);
    if (!list.length) return EMPTY_BACK;
    const index = Math.min(Math.max(Math.trunc(v.index), 0), list.length - 1);
    return { list, index };
  } catch {
    return EMPTY_BACK;
  }
}
