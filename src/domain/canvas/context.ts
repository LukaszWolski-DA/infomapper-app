// Where «Add context…»'s cards go (slice 64, AC-7; acceptance doc § 6, D-S6, D-T3): sources in columns to the left of
// the object by distance, targets to the right, related entities in rows of three below it, requirement cards in one
// column after the last target column. Every card keeps clear of the cards, blocks, notes and requirement cards already
// there and of the expanded frames (D-S6: an added card never joins a frame), moving down in 16 px steps as «Show its
// sources» does (`besideSpots`); on the 8 px grid. Pure: the dialog and the tests place the same way.

import { REQUIREMENT_CARD_WIDTH } from "@/domain/model/card-kinds";
import { REQUIREMENT_PLACING } from "@/domain/model/requirement-placement";
import { BESIDE_GAP, CARD_W, snap8, type Rect } from "./geometry";

/** Space kept free around a placed card (as `besideSpots`). */
const GAP = 24;
/** Between cards stacked in one column. */
const STACK = 32;
/** Related entities: the room under the object, the gap between them in a row, three to a row (prototype 22.1). */
const RELATED = { below: 120, gap: 48, perRow: 3 } as const;
/** The requirement cards' column, after the last target column (prototype 22.1). */
const REQUIREMENT_GAP = 120;
const MAX_STEPS = 800;

export interface ContextCardToPlace {
  /** The caller's key (`entity:{id}`, `source_table:{id}`, `requirement:{id}`). */
  readonly key: string;
  readonly h: number;
}

export interface ContextLayoutInput {
  /** The object's card (or its collapsed frame's block). */
  readonly anchor: Rect;
  /** Sources by distance (1, 2, …), each column top-down in the given order. */
  readonly sources: readonly (ContextCardToPlace & { distance: number })[];
  readonly targets: readonly (ContextCardToPlace & { distance: number })[];
  readonly related: readonly ContextCardToPlace[];
  readonly requirements: readonly ContextCardToPlace[];
  /** Cards, blocks, notes and requirement cards on the canvas. */
  readonly occupied: readonly Rect[];
  /** The expanded frames, their name strip included. */
  readonly frames: readonly Rect[];
  /** An entity's or a table's width (the canvas's default). */
  readonly width?: number;
}

export interface ContextLayout {
  readonly spots: ReadonlyMap<string, { x: number; y: number }>;
  /** The object and every placed card: what the view fits. */
  readonly bounds: Rect;
}

const clash = (taken: readonly Rect[], r: Rect, gap: number) =>
  taken.some((o) => r.x < o.x + o.w + gap && r.x + r.w + gap > o.x && r.y < o.y + o.h + gap && r.y + r.h + gap > o.y);

export function contextLayout(input: ContextLayoutInput): ContextLayout {
  const w = input.width ?? CARD_W;
  const a = input.anchor;
  const taken: Rect[] = [...input.occupied, ...input.frames];
  const spots = new Map<string, { x: number; y: number }>();
  const placed: Rect[] = [];
  /** The first free place at x, from y down; taken at once. */
  const put = (key: string, x: number, y: number, cw: number, h: number, gap = GAP): number => {
    let yy = snap8(y);
    for (let n = 0; n < MAX_STEPS && clash(taken, { x, y: yy, w: cw, h }, gap); n++) yy += 16;
    const r = { x, y: yy, w: cw, h };
    taken.push(r);
    placed.push(r);
    spots.set(key, { x, y: yy });
    return yy;
  };
  const columns = (cards: readonly (ContextCardToPlace & { distance: number })[], xOf: (distance: number) => number) => {
    const byDistance = new Map<number, ContextCardToPlace[]>();
    for (const c of cards) (byDistance.get(c.distance) ?? byDistance.set(c.distance, []).get(c.distance)!).push(c);
    for (const [d, list] of [...byDistance].sort(([x], [y]) => x - y)) {
      const x = snap8(xOf(d));
      let y = a.y;
      for (const c of list) y = put(c.key, x, y, w, c.h) + c.h + STACK;
    }
  };
  const col = w + BESIDE_GAP;
  columns(input.sources, (d) => a.x - BESIDE_GAP - w - (d - 1) * col);
  columns(input.targets, (d) => a.x + a.w + BESIDE_GAP + (d - 1) * col);
  const targetsRight = Math.max(a.x + a.w, ...input.targets.map((c) => spots.get(c.key)!.x + w));

  // related entities: rows of three below the object, the middle one under it
  input.related.forEach((c, i) => {
    const x = snap8(a.x + ((i % RELATED.perRow) - 1) * (w + RELATED.gap));
    const row = Math.floor(i / RELATED.perRow);
    put(c.key, x, a.y + a.h + RELATED.below + row * RELATED.gap, w, c.h);
  });

  // requirement cards: one column after the farthest target column (or the object), from its top
  if (input.requirements.length) {
    const x = snap8(targetsRight + REQUIREMENT_GAP);
    let y = a.y;
    for (const c of input.requirements) y = put(c.key, x, y, REQUIREMENT_CARD_WIDTH, c.h, REQUIREMENT_PLACING.margin) + c.h + REQUIREMENT_PLACING.stack;
  }

  const all = [a, ...placed];
  const x0 = Math.min(...all.map((r) => r.x)), y0 = Math.min(...all.map((r) => r.y));
  const x1 = Math.max(...all.map((r) => r.x + r.w)), y1 = Math.max(...all.map((r) => r.y + r.h));
  return { spots, bounds: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } };
}
