// The presets a new document is made from (slice 25, step 1's D1 as Łukasz answered): the prototype's labels, each with
// this slice's sections only. A module's section ends a preset when its kind names the preset and it is available as
// the document is made (InfoCube's Dimensional model ends the source-to-target one while InfoCube is on).

import type { DocumentSectionKind } from "@/domain/document/sections";
import type { Uuid } from "@/domain/ids";
import type { DocLanguage, Workspace } from "@/domain/types";
import type { FigureLook } from "@/domain/document/figure-entry";
import { newFigure } from "@/domain/document/figure-entry";
import { diagramFigures } from "./figures";
import { label } from "./labels";
import type { DocumentPreset, DocumentSection, MappingFilter } from "./types";

/**
 * A preset's section: an own type with its options over the type's defaults, or where the modules' sections go.
 * Slice 27 (D9): Diagrams' `figures`, the look of the figures it is made with (one whole canvas each of the scope's).
 */
export type PresetSection =
  | {
      readonly type: string;
      readonly options?: Readonly<Record<string, unknown>>;
      readonly figures?: Partial<FigureLook>;
      /** Slice 36: the overview's figure, the first canvas of the scope's (the first project's first in tab order). */
      readonly firstFigure?: true;
    }
  | { readonly modules: true };

export interface Preset {
  readonly code: DocumentPreset;
  /** The new document's name, and the preset's label in the New document dialog. */
  readonly label: string;
  readonly description: string;
  readonly audience: string | null;
  readonly mappings: MappingFilter;
  /** The draft mark (the ETL preset has none, the prototype's). */
  readonly watermark: boolean;
  /** Slice 36: made from a baseline (the newest, or the one chosen); refused while the workspace has none. */
  readonly fromBaseline?: true;
  readonly sections: readonly PresetSection[];
}

/** Slice 36: the sign-off's Text to fill in (the prototype's). */
export const SIGNOFF_BODY = ["Scope of this stage: …", "Assumptions: …", "Open points: …"].join("\n\n");

const INTRODUCTION =
  "This document describes the data the warehouse will hold, in business terms. Definitions come from the model; ask the data owner listed for each requirement about anything unclear.";

/**
 * Slice 26 (D2 as Łukasz answered): the prototype's presets without Changes since a baseline; the sign-off preset comes
 * with baselines. Slice 27, step 3: their Diagrams (the business dictionary's adjusted to keys and relationships only,
 * the ETL specification's as on the canvas) and the prototype's descriptions with them.
 */
export const PRESETS: readonly Preset[] = [
  {
    code: "dictionary",
    label: "Data dictionary for the business",
    description: "Definitions, personal data and requirements, with key-only diagrams. No technical mapping detail.",
    audience: "Business",
    mappings: "approved",
    watermark: true,
    sections: [
      { type: "text", options: { body: INTRODUCTION } },
      { type: "overview" },
      { type: "conv", options: { statuses: false, types: false, marks: true } },
      { type: "diagrams", figures: { view: "custom", rows: "keys", lines: { rel: true, map: false, src: false, cube: false }, status: false } },
      { type: "dict", options: { columns: ["attribute", "alias", "type", "pii", "definition"], entity: ["alias", "definition"] } },
      { type: "reqs", options: { columns: ["key", "name", "kind", "coverage"] } },
      { type: "dq", options: { columns: ["key", "name", "appliesTo", "description"] } },
      { type: "classreg" },
    ],
  },
  {
    code: "s2t",
    label: "Source-to-target specification for ETL",
    description: "Every mapping with rules, types and status; source tables; full diagrams with mapping lines.",
    audience: "ETL developers",
    mappings: "notdraft",
    watermark: false,
    sections: [
      { type: "conv", options: { stereotypes: false } },
      { type: "diagrams", figures: { view: "canvas" } },
      { type: "s2t", options: { columns: ["target", "targetType", "system", "sourceColumn", "sourceType", "rule", "status", "typeCheck"], unmapped: true } },
      { type: "sources" },
      { modules: true },
      { type: "dq" },
    ],
  },
  // slice 36 (B4.5, the prototype's `PRESETS.signoff`): every section's options the app's defaults but Text's and the
  // overview's figure
  {
    code: "signoff",
    label: "Sign-off package for the client",
    description: "From a baseline: cover, introduction, overview, diagrams, dictionary, mappings, requirements and changes.",
    audience: "Client",
    mappings: "all",
    watermark: false,
    fromBaseline: true,
    sections: [
      { type: "text", options: { body: SIGNOFF_BODY } },
      { type: "conv" },
      { type: "overview", firstFigure: true },
      { type: "ready" },
      { type: "diagrams" },
      { type: "dict" },
      { type: "s2t" },
      { type: "reqs" },
      { type: "trace" },
      { type: "dq" },
      { type: "sources" },
      { type: "classreg" },
      { type: "changes" },
    ],
  },
  {
    code: "blank",
    label: "Blank document",
    description: "A cover and an empty introduction. Add the sections you need.",
    audience: null,
    mappings: "all",
    watermark: true,
    sections: [{ type: "text", options: { body: "" } }],
  },
];

/** A new section entry: on, the type's default heading, on a new page (slice 26, F10). */
export const newSection = (id: Uuid, type: string, options: Record<string, unknown>, newPage = true): DocumentSection => ({ id, type, on: true, heading: null, newPage, options });

export const presetOf = (code: DocumentPreset): Preset => PRESETS.find((p) => p.code === code)!;

/**
 * A new document's sections from its preset: each own section with its kind's defaults and the preset's options over
 * them; where the preset says, every registered kind that names the preset and is available in the workspace now, with
 * its defaults; all on.
 */
export function presetSections(
  preset: Preset,
  kinds: Iterable<DocumentSectionKind>,
  workspace: Workspace,
  newId: () => Uuid,
  canvasIds: readonly Uuid[] = [],
  /** Slice 36: the document's language, for the overview figure's caption. */
  language: DocLanguage = workspace.doc_language,
): DocumentSection[] {
  const all = [...kinds];
  const byType = new Map(all.map((k) => [k.type, k]));
  return preset.sections.flatMap((s) => {
    if ("modules" in s) return all.filter((k) => k.presets.includes(preset.code) && k.available(workspace)).map((k) => newSection(newId(), k.type, k.defaults(), !k.samePage));
    const kind = byType.get(s.type);
    const id = newId();
    const options = { ...(kind?.defaults() ?? {}), ...structuredClone(s.options ?? {}) };
    // slice 27 (D9): Diagrams is made with one figure per canvas of the scope's, in the preset's look
    if (s.type === "diagrams") options.figures = diagramFigures(canvasIds, newId, s.figures);
    // slice 36: the sign-off's overview shows the first canvas, captioned as the prototype's
    if (s.firstFigure && canvasIds[0]) options.figures = [{ ...newFigure(newId(), canvasIds[0]), caption: label(language, "figLogical") }];
    return [newSection(id, s.type, options, !kind?.samePage)];
  });
}
