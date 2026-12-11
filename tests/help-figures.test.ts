// Slice 48, step 3b (AC-5, H2.3, H3.1, H5.6): every term topic's figure is drawn by the documents' figure engine from the
// example's seed, from the canvas its "Open in example" opens, with the same cards; the guides and modules have none.

import { describe, expect, it } from "vitest";
import { FIGURE_TOPICS, exampleSnapshot, hasHelpFigure, helpFigure, helpFigureDrawing } from "@/compose/help-figures";
import { helpPlace } from "@/data/example/places";
import { EXAMPLE_IDS } from "@/data/example/ids";
import { EXAMPLE_TWO_ROW_CANVASES } from "@/data/example/seed";
import { HELP_TOPICS } from "@/domain/help/topics";

const canvasOfPlace = (href: string) => /\/c\/([^/?]+)/.exec(href)![1]!;

describe("the help's figures", () => {
  it("are the 26 term topics' (slice 50: chapter B's six; slice 51: chapter C's ten), and no guide's or module's", () => {
    expect(FIGURE_TOPICS.map((t) => t.id)).toHaveLength(26);
    for (const t of HELP_TOPICS) expect(hasHelpFigure(t.id)).toBe(t.kind === "term");
  });

  it("are drawn from the canvas 'Open in example' opens, with that canvas's cards (AC-5)", async () => {
    const snapshot = await exampleSnapshot();
    for (const topic of FIGURE_TOPICS) {
      const canvasId = canvasOfPlace(helpPlace(topic).href);
      const drawing = helpFigureDrawing(snapshot, topic);
      expect(drawing.kind, topic.id).toBe("drawn");
      if (drawing.kind !== "drawn") continue;
      const items = snapshot.canvasItems.filter((i) => i.canvas_id === canvasId && i.deleted_at === null);
      expect(items.length, topic.id).toBeGreaterThan(0);
      expect(drawing.content.cards.map((c) => c.id).sort(), topic.id).toEqual(items.map((i) => i.id).sort());
      // each card under its object's name, on the canvas's own row: one row, left to right (H3.1), so a landscape figure;
      // Topic: Source systems in two rows of four, the one exception (Łukasz, 11 December 2026: `EXAMPLE_TWO_ROW_CANVASES`)
      // Topic: Aliases shows the entities' aliases (slice 51, C5), as the canvas does
      const aliases = canvasId === EXAMPLE_IDS.canvas("aliases");
      const names = new Map([...snapshot.model.entities.map((e) => [e.id, (aliases && e.alias) || e.name] as const), ...snapshot.model.sourceTables.map((t) => [t.id, t.name] as const)]);
      // the two-row exceptions (Łukasz, 11 December 2026): Topic: Source systems (no term's) and Topic: Informative entity
      const twoRows = Object.keys(EXAMPLE_TWO_ROW_CANVASES).some((k) => canvasId === EXAMPLE_IDS.canvas(k as keyof typeof EXAMPLE_TWO_ROW_CANVASES));
      const readingOrder = [...items].sort((a, b) => (twoRows ? a.y - b.y : 0) || a.x - b.x);
      const drawnNames = drawing.content.cards.map((c) => c.name);
      const expected = readingOrder.map((i) => names.get((i.entity_id ?? i.source_table_id)!));
      expect(twoRows ? [...drawnNames].sort() : drawnNames, topic.id).toEqual(twoRows ? [...expected].sort() : expected);
      expect(new Set(items.map((i) => i.y)).size, topic.id).toBe(twoRows ? 2 : 1);
      // a landscape figure, but for a canvas of one card (Topic: Notes, RENTAL alone): one card is taller than wide
      if (items.length > 1) expect(drawing.box.w, topic.id).toBeGreaterThan(drawing.box.h);
    }
  });

  // fix/help-2a-canvases (Łukasz's option (a), 11 December 2026): a term topic's figure is the whole canvas its "Open in
  // example" opens, so every term topic opens a canvas of its own, in Help 1 and Help 2 alike; guides and modules may
  // open a term topic's canvas, since they draw no figure
  it("are each drawn from a canvas of its own: no two term topics share a figure's canvas", () => {
    const canvases = FIGURE_TOPICS.map((t) => [t.id, canvasOfPlace(helpPlace(t).href)] as const);
    const byCanvas = new Map<string, string[]>();
    for (const [id, canvas] of canvases) byCanvas.set(canvas, [...(byCanvas.get(canvas) ?? []), id]);
    expect([...byCanvas.values()].filter((ids) => ids.length > 1)).toEqual([]);
    expect(byCanvas.size).toBe(FIGURE_TOPICS.length);
    // Topic: Source systems is no term topic's: it is chapter B's guides' (B1, B2)
    expect(canvases.some(([, c]) => c === EXAMPLE_IDS.canvas("sources"))).toBe(false);
  });

  it("are answered with the SVG, its faces and the canvas's name as the caption, drawn once per process", async () => {
    const roles = FIGURE_TOPICS.find((t) => t.id === "roles")!;
    const figure = await helpFigure(roles.id);
    expect(figure.drawn).toBe(true);
    if (!figure.drawn) return;
    expect(figure.caption).toBe("Role-playing dimensions");
    expect(figure.svg.startsWith("<svg")).toBe(true);
    expect(figure.faces).toContain("sans-400");
    expect(helpFigure(roles.id)).toBe(helpFigure(roles.id));
  });

  it("answer 'not drawn' for a topic without a figure", async () => {
    expect(await helpFigure("a_orgs")).toEqual({ drawn: false });
    expect(await helpFigure("nothing")).toEqual({ drawn: false });
  });
});
