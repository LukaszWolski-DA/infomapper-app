// The help's figures (slice 48, step 3b; H2.3, H3.1, H5.4, H5.6, AC-5): each term topic's canvas of the example, drawn by
// the documents' figure engine (`figureDrawing`, D-82) from the example's committed seed, "as on the canvas", the whole
// canvas, in colour, with InfoCube's roles, feeds and lines (the example has InfoCube on). No licence plays a part: the
// seed is the same for everyone and the engine is InfoMapper's domain. The seed changes only with a deployment, so a
// figure is drawn once per process (`helpFigure`'s memo); the route `/help/figure/{topic}` is prerendered at `next build`,
// so a deployment draws each figure once, at its build.

import { ENGLISH_FIGURE_WORDS, figureDrawing, type FigureDrawing, type FigureSpec } from "@/domain/document/figure";
import { HELP_TOPICS, helpTopic, topicCanvas, type HelpTopic } from "@/domain/help/topics";
import type { Uuid } from "@/domain/ids";
import type { WorkspaceSnapshot } from "@/domain/model/workspace-model";
import type { ModuleTable } from "@/domain/types";
import { EXAMPLE_IDS, exampleId } from "@/data/example/ids";
import { exampleStore } from "@/data/example/store";
import { DOCUMENT_TABLES, documentStateFor } from "./documents";
import { STORE_SCHEMA } from "./tables";

/** A term topic's figure, as the help page draws it: the SVG with the IBM Plex faces it uses, and its caption. */
export type HelpFigure =
  | {
      readonly drawn: true;
      readonly svg: string;
      readonly faces: readonly string[];
      /** The canvas's name without "Topic: " (the prototype's caption). */
      readonly caption: string;
      /** Its width and height in canvas pixels (the `viewBox`). */
      readonly width: number;
      readonly height: number;
    }
  | { readonly drawn: false };

/** The topics with a figure: the terms (the guides and the modules have none, as in the prototype). */
export const FIGURE_TOPICS: readonly HelpTopic[] = HELP_TOPICS.filter((t) => t.kind === "term");

export const hasHelpFigure = (topicId: string): boolean => FIGURE_TOPICS.some((t) => t.id === topicId);

/** The canvas a topic's figure is drawn from: the one its "Open in example" opens. */
export function figureCanvasId(topic: HelpTopic): Uuid {
  const canvas = topicCanvas(topic);
  if (!canvas) throw new Error(`The topic ${topic.id} opens no canvas, so it has no figure.`);
  return exampleId(`canvas:${canvas}`);
}

const SPEC = (canvasId: Uuid): FigureSpec => ({
  canvasId,
  frameId: null,
  view: "canvas",
  rows: "canvas",
  lines: { rel: true, map: true, src: true, cube: true },
  status: true,
});

/** The figure engine's drawing of a topic's canvas from the example's snapshot (pure over it). */
export const helpFigureDrawing = (snapshot: WorkspaceSnapshot<ModuleTable>, topic: HelpTopic): FigureDrawing => exampleCanvasDrawing(snapshot, figureCanvasId(topic));

/** Any canvas of the example drawn as the help draws a topic's (slice 52, D-T3: the test that no line passes through a card). */
export function exampleCanvasDrawing(snapshot: WorkspaceSnapshot<ModuleTable>, canvasId: Uuid): FigureDrawing {
  const state = documentStateFor(snapshot);
  const model = snapshot.model;
  return figureDrawing(
    {
      snapshot,
      requirements: state.requirements,
      // the whole example: every entity, table and mapping, both levels
      scope: {
        entityIds: new Set(model.entities.map((e) => e.id)),
        tableIds: new Set(model.sourceTables.map((t) => t.id)),
        logical: true,
        dimensional: true,
        mappings: "all",
      },
      dimensionalOn: state.modules.dimensionalOn,
      modules: state.modules.figures,
      language: "en",
      words: ENGLISH_FIGURE_WORDS,
      notation: "ie",
      mono: false,
    },
    SPEC(canvasId),
  );
}

/** The example's snapshot, as a document reads one (the module tables of `DOCUMENT_TABLES`). */
export async function exampleSnapshot(): Promise<WorkspaceSnapshot<ModuleTable>> {
  const snapshot = await exampleStore(STORE_SCHEMA).snapshot(EXAMPLE_IDS.workspace, DOCUMENT_TABLES);
  if (!snapshot) throw new Error("The example's workspace is missing from its seed.");
  return snapshot;
}

const made = new Map<string, Promise<HelpFigure>>();

/**
 * A term topic's figure, drawn once per process. A topic without a figure, a canvas the seed lacks or a drawing that
 * throws answers `{ drawn: false }` (the page says "The figure could not be drawn."), never an error.
 */
export function helpFigure(topicId: string): Promise<HelpFigure> {
  let figure = made.get(topicId);
  if (!figure) {
    figure = drawFigure(topicId);
    made.set(topicId, figure);
  }
  return figure;
}

async function drawFigure(topicId: string): Promise<HelpFigure> {
  if (!hasHelpFigure(topicId)) return { drawn: false };
  const topic = helpTopic(topicId);
  try {
    const snapshot = await exampleSnapshot();
    const drawing = helpFigureDrawing(snapshot, topic);
    if (drawing.kind !== "drawn") return { drawn: false };
    const canvas = snapshot.canvases.find((c) => c.id === figureCanvasId(topic))!;
    return {
      drawn: true,
      svg: drawing.svg,
      faces: drawing.faces,
      caption: canvas.name.replace(/^Topic: /, ""),
      width: Math.round(drawing.box.w),
      height: Math.round(drawing.box.h),
    };
  } catch (e) {
    console.warn("A help figure could not be drawn:", topicId, e instanceof Error ? e.message : e);
    return { drawn: false };
  }
}
