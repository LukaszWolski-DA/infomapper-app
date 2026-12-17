// Where an import's cards go (slice 62, L2, D-S8, D-T11): one concept frame per concept with entities, the frames in one
// row in L2's order (`LdmPlan.order`), starting 160 px to the right of what the canvas already holds and 40 px below its
// top (on the 8 px grid; at (32, 40) on an empty canvas), 96 px apart. Each frame is «Arrange into frames»' block
// (`arrangeIntoFrames`: two columns above two entities, 32 px between cards), the cards' heights the canvas's own
// (`cardHeightFor`, every row shown). Pure.

import { cardHeightFor } from "../model/card-size";
import { ARRANGE, arrangeIntoFrames, DEFAULT_CARD_WIDTH, type Point, type Rect } from "../model/frames";
import type { LdmPlan } from "./plan";

export interface LdmLayout {
  /** One per concept with entities, in the row's order. */
  frames: { concept: string; rect: Rect }[];
  /** Each entity's card, by the plan's entity key. */
  positions: Map<string, Point>;
  /** What the import placed, with room for the frames' names above them: the view fits it. */
  bounds: Rect | null;
}

const GRID = 8;
/** A frame's name sits above it (the canvas's `zoomToFrame` leaves 30 px). */
const NAME_ROOM = 30;

export function ldmLayout(plan: Pick<LdmPlan, "order" | "entities">, content: Rect | null): LdmLayout {
  const x0 = content ? Math.ceil((content.x + content.width + 160) / GRID) * GRID : 32;
  const y0 = content ? Math.round(content.y / GRID) * GRID + 40 : 40;
  const frames: LdmLayout["frames"] = [];
  const positions = new Map<string, Point>();
  let x = x0;
  for (const concept of plan.order) {
    const entities = plan.entities.filter((e) => e.concept === concept);
    if (!entities.length) continue;
    const cards = entities.map((e) => ({ id: e.key, width: DEFAULT_CARD_WIDTH, height: cardHeightFor(e.attributes.length) }));
    const arranged = arrangeIntoFrames([], [{ refId: concept, cards }]);
    const f = arranged.frames[0]!;
    // the block was laid out at (0, 0): move it to its place in the row
    const dx = x - f.x;
    const dy = y0 - f.y;
    for (const [id, p] of arranged.positions) positions.set(id, { x: p.x + dx, y: p.y + dy });
    frames.push({ concept, rect: { x, y: y0, width: f.width, height: f.height } });
    x += f.width + ARRANGE.frameGap;
  }
  if (!frames.length) return { frames, positions, bounds: null };
  const right = Math.max(...frames.map((f) => f.rect.x + f.rect.width));
  const bottom = Math.max(...frames.map((f) => f.rect.y + f.rect.height));
  return { frames, positions, bounds: { x: x0, y: y0 - NAME_ROOM, width: right - x0, height: bottom - y0 + NAME_ROOM } };
}
