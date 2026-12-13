// Slice 48, step 3b (AC-5, H2.3, H3.1, H5.6): every term topic's figure is drawn by the documents' figure engine from the
// example's seed, from the canvas its "Open in example" opens, with the same cards; the guides and modules have none.

import { describe, expect, it } from "vitest";
import { FIGURE_TOPICS, exampleCanvasDrawing, exampleSnapshot, hasHelpFigure, helpFigure, helpFigureDrawing } from "@/compose/help-figures";
import { figureBoxes, linesThroughCards } from "./lib/figure-lines";
import { helpPlace } from "@/data/example/places";
import { EXAMPLE_IDS } from "@/data/example/ids";
import { EXAMPLE_TWO_ROW_CANVASES } from "@/data/example/seed";
import { HELP_TOPICS } from "@/domain/help/topics";
import { cardShownNames } from "@/domain/model/aliases";

const canvasOfPlace = (href: string) => /\/c\/([^/?]+)/.exec(href)![1]!;

describe("the help's figures", () => {
  it("are the 56 term topics' (slice 50: chapter B's six; slice 51: chapter C's ten; slice 52: chapter D's five; slice 53: chapter G's ten; slice 55: chapter E's six; slice 56: chapter F's nine), and no guide's or module's", () => {
    expect(FIGURE_TOPICS.map((t) => t.id)).toHaveLength(56);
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
      // slice 55: requirement cards are the figure's `requirements`, by their keys; the others its `cards`
      const modelItems = items.filter((i) => !i.requirement_id);
      expect(drawing.content.cards.map((c) => c.id).sort(), topic.id).toEqual(modelItems.map((i) => i.id).sort());
      const keyOf = new Map(snapshot.requirements.map((r) => [r.id, r.key]));
      expect(drawing.content.requirements.map((r) => r.key).sort(), topic.id).toEqual(items.filter((i) => i.requirement_id).map((i) => keyOf.get(i.requirement_id!)).sort());
      // each card under its object's name, on the canvas's own row: one row, left to right (H3.1), so a landscape figure;
      // Topic: Source systems in two rows of four, the one exception (Łukasz, 11 December 2026: `EXAMPLE_TWO_ROW_CANVASES`)
      // Topic: Aliases shows the entities' aliases (slice 51, C5), as the canvas does; slice 56 (D-T6): every card shows its
      // header by its canvas's mode and its own exception (Topic: Names on a canvas: Customer's card shows its name)
      const canvas = snapshot.canvases.find((c) => c.id === canvasId)!;
      const entityHeader = (i: (typeof items)[number]) => {
        const e = snapshot.model.entities.find((x) => x.id === i.entity_id)!;
        return cardShownNames(i, canvas, e, []).header;
      };
      const tableName = new Map(snapshot.model.sourceTables.map((t) => [t.id, t.name] as const));
      // the two-row exceptions (Łukasz, 11 December 2026): Topic: Source systems (no term's) and Topic: Informative entity
      const twoRows = Object.keys(EXAMPLE_TWO_ROW_CANVASES).some((k) => canvasId === EXAMPLE_IDS.canvas(k as keyof typeof EXAMPLE_TWO_ROW_CANVASES));
      const readingOrder = [...modelItems].sort((a, b) => (twoRows ? a.y - b.y : 0) || a.x - b.x);
      const drawnNames = drawing.content.cards.map((c) => c.name);
      const expected = readingOrder.map((i) => (i.entity_id ? entityHeader(i) : tableName.get(i.source_table_id!)));
      // the engine lists source tables before entities (`buildCards`): since slice 52 a table may stand right of an entity
      // in one row (Topic: Statuses, Type check, Sent back to review: no line through a card), so the names are compared as
      // a set; the row is the next line's check
      expect([...drawnNames].sort(), topic.id).toEqual([...expected].sort());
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

  // slice 52 (D-E5, D-T3; Łukasz, 11 December 2026): one row, unless a line would pass through a card; then two rows. On
  // every canvas of the example, a topic's or not, no line passes through a card, with no exception
  it("draw no line through a card, on any canvas of the example", async () => {
    const snapshot = await exampleSnapshot();
    expect(snapshot.canvases.length).toBe(58);
    for (const canvas of snapshot.canvases) {
      const drawing = exampleCanvasDrawing(snapshot, canvas.id);
      expect(drawing.kind, canvas.name).toBe("drawn");
      if (drawing.kind !== "drawn") continue;
      // the reader finds every card (the requirement cards included), so a box it missed cannot hide a line; slice 56
      // (D-T6): a collapsed frame's cards are its one block (Topic: Frames' Later)
      const items = snapshot.canvasItems.filter((i) => i.canvas_id === canvas.id && i.deleted_at === null);
      const collapsed = new Set(snapshot.frames.filter((f) => f.canvas_id === canvas.id && f.deleted_at === null && f.collapsed).map((f) => f.id));
      const inBlocks = items.filter((i) => i.frame_id && collapsed.has(i.frame_id));
      const blocks = new Set(inBlocks.map((i) => i.frame_id)).size;
      expect(figureBoxes(drawing.svg).length, canvas.name).toBe(items.length - inBlocks.length + blocks);
      expect(linesThroughCards(drawing.svg), canvas.name).toEqual([]);
    }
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
