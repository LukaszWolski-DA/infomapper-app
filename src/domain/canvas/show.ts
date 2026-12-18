// Navigation to the canvas (slice 47, D-98): the view that shows an object and the canvas that shows it best. Pure:
// the canvas, its panels, the project home and the arrivals read them.

import { clamp, MAX_ZOOM, MIN_ZOOM, TOOLBAR_TOP_ROOM, type Rect, type Viewport } from "./geometry";

/** At or above this zoom a shown object keeps the zoom: a row's 12.5 px text is drawn at 8.75 px (Łukasz, A3). */
export const SHOW_MIN_ZOOM = 0.7;
/** Below it, the zoom a shown object gets. */
export const SHOW_ZOOM = 1;
/** Room left around a shown object that is fitted, in screen pixels. */
export const SHOW_MARGIN = 40;

/**
 * The view that shows a box, centred in the room below the canvas toolbar: the zoom kept from 70 %, else 100 %; a box
 * that does not fit at that zoom is fitted at up to it (S47-03). `topPart`: a single card taller than the room keeps
 * the zoom and shows its top part instead of being shrunk (as centring a tall card always did).
 */
export function showViewport(
  box: Rect,
  screen: { width: number; height: number },
  zoom: number,
  { top = TOOLBAR_TOP_ROOM, topPart = false }: { top?: number; topPart?: boolean } = {},
): Viewport {
  const want = zoom >= SHOW_MIN_ZOOM ? zoom : SHOW_ZOOM;
  const roomW = Math.max(1, screen.width - 2 * SHOW_MARGIN);
  const roomH = Math.max(1, screen.height - top - 2 * SHOW_MARGIN);
  const h = topPart ? Math.min(box.h, roomH / want) : box.h;
  const fit = Math.min(roomW / Math.max(1, box.w), roomH / Math.max(1, h));
  const z = clamp(Math.min(want, fit), MIN_ZOOM, MAX_ZOOM);
  const midY = top + (screen.height - top) / 2;
  return { zoom: z, x: screen.width / 2 - (box.x + box.w / 2) * z, y: midY - (box.y + h / 2) * z };
}

/** The box around several boxes; null for none. */
export function unionRect(boxes: readonly Rect[]): Rect | null {
  if (!boxes.length) return null;
  const x0 = Math.min(...boxes.map((b) => b.x)), y0 = Math.min(...boxes.map((b) => b.y));
  const x1 = Math.max(...boxes.map((b) => b.x + b.w)), y1 = Math.max(...boxes.map((b) => b.y + b.h));
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** A canvas a jump may open, with its place in the order ties go by (the open project's tabs first). */
export interface RankedCanvas {
  id: string;
  rank: number;
  /**
   * Hidden from the person's tabs in the project the jump opens it in (slice 64, H3, D-T9): chosen only when no canvas
   * that is not hidden shows any anchor. Absent: not hidden.
   */
  hidden?: boolean;
}

/**
 * The canvas that shows an object best (S47-02): the number of its anchors with a card there (an entity's or a
 * table's own card; a mapping's target entity and input tables; a relationship's two entities; a requirement's card and
 * its scope's entities and tables, slice 4b-2's item 23). The open canvas wins whenever it shows any of them (a
 * temporary tab too: the person is looking at it); else the highest score among the canvases not hidden from the
 * person's tabs, ties to the lower rank; a hidden canvas only when none of those shows any (slice 64, H3). Null: no
 * canvas shows any.
 */
export function bestCanvas(
  anchors: readonly string[],
  canvasesOf: Readonly<Record<string, readonly string[] | undefined>>,
  canvases: readonly RankedCanvas[],
  current: string | null,
): string | null {
  const score = new Map<string, number>();
  for (const a of new Set(anchors)) for (const c of new Set(canvasesOf[a] ?? [])) score.set(c, (score.get(c) ?? 0) + 1);
  if (current && (score.get(current) ?? 0) > 0) return current;
  const pick = (among: readonly RankedCanvas[]): string | null => {
    let best: RankedCanvas | null = null;
    let bestScore = 0;
    for (const c of [...among].sort((a, b) => a.rank - b.rank)) {
      const s = score.get(c.id) ?? 0;
      if (s > bestScore) {
        best = c;
        bestScore = s;
      }
    }
    return best?.id ?? null;
  };
  return pick(canvases.filter((c) => !c.hidden)) ?? pick(canvases.filter((c) => c.hidden));
}
