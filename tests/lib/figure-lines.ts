// Slice 52 (D-E5, D-T3; Łukasz, 11 December 2026): no line of a figure may pass through a card. Read from the figure
// engine's SVG (`src/domain/document/figure.ts`): a card, a collapsed frame's block or a requirement card is a group
// `<g transform="translate(x,y)">` whose first `<rect width=… height=…>` (no x or y) is its box; a line is a path of the
// class `s` (relationships, mappings, dimensional mappings, source keys) or `trace` (a requirement's trace). Each path's
// commands (M, L, C, absolute) are sampled; a sample more than 3 px inside a box is a line through a card. A path's own
// ends lie on its cards' edges, so they never count.

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Every box of the figure's cards, blocks and requirement cards. */
export function figureBoxes(svg: string): Box[] {
  const boxes: Box[] = [];
  const group = /<g transform="translate\(([-\d.]+),([-\d.]+)\)">(?:<clipPath[^>]*>.*?<\/clipPath>)?<rect width="([\d.]+)" height="([\d.]+)"/g;
  for (const m of svg.matchAll(group)) boxes.push({ x: +m[1]!, y: +m[2]!, w: +m[3]!, h: +m[4]! });
  return boxes;
}

type Pt = readonly [number, number];

/** The points along a path's `d` (absolute M, L, C, H, V). */
export function pathSamples(d: string, steps = 60): Pt[] {
  const tokens = d.match(/[MLCHVZ]|-?\d*\.?\d+(?:e-?\d+)?/gi) ?? [];
  const out: Pt[] = [];
  let at: Pt = [0, 0];
  let i = 0;
  const num = () => Number(tokens[i++]);
  while (i < tokens.length) {
    const cmd = tokens[i++]!;
    if (cmd === "M") at = [num(), num()];
    else if (cmd === "L" || cmd === "H" || cmd === "V") {
      const to: Pt = cmd === "L" ? [num(), num()] : cmd === "H" ? [num(), at[1]] : [at[0], num()];
      for (let k = 1; k < steps; k++) out.push([at[0] + ((to[0] - at[0]) * k) / steps, at[1] + ((to[1] - at[1]) * k) / steps]);
      at = to;
    } else if (cmd === "C") {
      const p1: Pt = [num(), num()], p2: Pt = [num(), num()], p3: Pt = [num(), num()];
      for (let k = 1; k < steps; k++) {
        const t = k / steps, u = 1 - t;
        out.push([
          u * u * u * at[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
          u * u * u * at[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
        ]);
      }
      at = p3;
    } else if (cmd.toUpperCase() !== "Z") throw new Error(`figure-lines: the path command ${cmd} is not read (${d.slice(0, 40)})`);
  }
  return out;
}

const INSET = 3;
const inside = ([x, y]: Pt, b: Box) => x > b.x + INSET && x < b.x + b.w - INSET && y > b.y + INSET && y < b.y + b.h - INSET;

/** The lines that pass through a box: each line's path start and the box it crosses. */
export function linesThroughCards(svg: string): string[] {
  const boxes = figureBoxes(svg);
  const hits: string[] = [];
  for (const m of svg.matchAll(/<path class="(s|trace)" d="([^"]+)"/g)) {
    const samples = pathSamples(m[2]!);
    for (const b of boxes) if (samples.some((p) => inside(p, b))) hits.push(`${m[1]} ${m[2]!.slice(0, 32)}… through the card at ${b.x},${b.y}`);
  }
  return hits;
}
