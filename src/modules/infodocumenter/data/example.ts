// The help's example, InfoDocumenter's part (fix/help-1-content, decision (a) 3; Q6 of its step 1): the example
// organization's licence, InfoDocumenter on in "Example – Bike rental", and its shared documents, each made by Alex from
// its preset as New document makes it (`presetSections`), then with the choices a person makes in the editor:
// - "Data dictionary for the business", its Model state the baseline "Stage 1 sign-off" (D-88);
// - slice 57 (Help 4c, D-V3, D-S3): "Source-to-target specification for ETL" from the live model, `Mappings included`
//   All, its "Draft" mark ticked (D-S2) and its Diagrams one figure, Topic: Statuses, adjusted and turned (D-S3);
// - slice 57 (D-V2, D-S4): "Sign-off package for the client" from "Hand-over to developers", in Polish, its Diagrams
//   Learn: A's canvases only.
// Run after both baselines by `buildExample` (`src/compose/example-seed.ts`), which passes the section kinds and the
// baselines' contents, so this module names no other.

import { EXAMPLE_BASELINE, EXAMPLE_HANDOVER, EXAMPLE_IDS, EXAMPLE_PEOPLE, exampleId } from "@/data/example/ids";
import type { DevDb } from "@/data/local/schema";
import type { BaselineContent } from "@/domain/baseline/content";
import type { DocumentSectionKind } from "@/domain/document/sections";
import type { FigureEntry } from "@/domain/document/figure-entry";
import type { Uuid } from "@/domain/ids";
import type { Canvas, DocLanguage, Project, ProjectCanvas } from "@/domain/types";
import { diagramCanvases } from "../domain/figures";
import { presetOf, presetSections } from "../domain/presets";
import { defaultStyle } from "../domain/style";
import type { DocumentDefinition, DocumentPreset, DocumentSection, MappingFilter } from "../domain/types";

/** The example's documents: their keys and names (the presets' labels). */
export const EXAMPLE_DOCUMENTS = {
  dictionary: { key: "infodoc:document:dictionary", name: "Data dictionary for the business" },
  // slice 57 (Help 4c, D-T1)
  s2t: { key: "infodoc:document:s2t", name: "Source-to-target specification for ETL" },
  signoff: { key: "infodoc:document:signoff", name: "Sign-off package for the client" },
} as const;
/** The dictionary, the example's first document (Help 1). */
export const EXAMPLE_DOCUMENT = EXAMPLE_DOCUMENTS.dictionary;

/** Slice 57 (D-T1): when Alex made the two documents of 9 December, after the hand-over (12:00 UTC). */
export const EXAMPLE_DOCUMENTS_AT = { signoff: "2026-12-09T12:10:00.000Z", s2t: "2026-12-09T12:30:00.000Z" } as const;

/** The parts of a model state the Diagrams' canvases are read from. */
interface CanvasSource {
  readonly projects: readonly Pick<Project, "id" | "created_at">[];
  readonly projectCanvases: readonly ProjectCanvas[];
  readonly canvases: readonly Pick<Canvas, "id" | "created_at" | "live_label_id">[];
}

/**
 * A baseline document's Diagrams canvases by the app's own rule (`documentCanvases`, `src/compose/document-model.ts`):
 * the baseline's canvases in Diagrams' order, label canvases left out, as they are not drawn from a baseline (slice 57,
 * F2: slice 56 filtered the canvases but not the project links, so the live canvas GDPR-3 stayed in the dictionary).
 */
function baselineCanvases(content: CanvasSource, chosen: readonly Uuid[] = []): Uuid[] {
  const drawn = content.canvases.filter((c) => !c.live_label_id);
  return diagramCanvases(content.projects, content.projectCanvases, chosen, chosen.length ? [] : drawn).filter((id) => drawn.some((c) => c.id === id));
}

export function addExampleDocument(
  db: DevDb & { document_definition: DocumentDefinition[] },
  kinds: Iterable<DocumentSectionKind>,
  contents: { readonly stage1: BaselineContent; readonly handover: BaselineContent },
): void {
  const ws = EXAMPLE_IDS.workspace;
  const workspace = db.workspace.find((w) => w.id === ws);
  if (!workspace) throw new Error("Example: no workspace");
  const alex = EXAMPLE_PEOPLE.alex.id;
  db.organization_licence.push({ id: exampleId("infodoc:licence"), version: 1, created_at: EXAMPLE_BASELINE.documentAt, created_by: alex, updated_at: EXAMPLE_BASELINE.documentAt, updated_by: alex, deleted_at: null, organization_id: EXAMPLE_IDS.organization, module: "infodoc" });
  workspace.infodoc = true;
  const list = [...kinds];

  const make = (
    doc: { readonly key: string; readonly name: string },
    preset: DocumentPreset,
    at: string,
    source: { readonly baselineKey: string } | null,
    canvasIds: readonly Uuid[],
    choices: { readonly language?: DocLanguage; readonly watermark?: boolean; readonly mappings?: MappingFilter } = {},
  ): DocumentDefinition => {
    const p = presetOf(preset);
    let n = 0;
    const language = choices.language ?? null;
    return {
      id: exampleId(doc.key),
      workspace_id: ws,
      version: 1,
      created_at: at,
      created_by: alex,
      updated_at: at,
      updated_by: alex,
      deleted_at: null,
      name: doc.name,
      author_id: alex,
      shared: true,
      audience: p.audience,
      preset,
      source_kind: source ? "baseline" : "live",
      baseline_id: source ? exampleId(source.baselineKey) : null,
      scope: { projects: [], concepts: [], logical: true, dimensional: true, mappings: choices.mappings ?? p.mappings },
      cover: { title: null, subtitle: null, version: null, status: null, preparedBy: null },
      style: defaultStyle({ language, watermark: choices.watermark ?? (source ? false : p.watermark) }),
      sections: presetSections(p, list, workspace, () => exampleId(`${doc.key}:section:${n++}`), canvasIds, language ?? workspace.doc_language),
    };
  };

  // the dictionary (Help 1): from Stage 1 sign-off, with its draft mark as it was made then; slice 57 (F13, Łukasz's
  // decision after step 2): its Diagrams hold Learn: A's canvases only, as the sign-off package's: one figure per canvas
  // of the whole example (57) is more than a section holds (`FIGURES_MAX`, 50), and the lesson canvases are no business
  // reading
  const dictionary = make(EXAMPLE_DOCUMENTS.dictionary, "dictionary", EXAMPLE_BASELINE.documentAt, { baselineKey: EXAMPLE_BASELINE.key }, baselineCanvases(contents.stage1, [EXAMPLE_IDS.project("a")]), { watermark: true });

  // the specification (D-S2, D-S3): the live model, all mappings, the draft mark ticked, one figure of Topic: Statuses
  const made = make(EXAMPLE_DOCUMENTS.s2t, "s2t", EXAMPLE_DOCUMENTS_AT.s2t, null, [exampleId("canvas:statuses")], { watermark: true, mappings: "all" });
  const statuses: Partial<FigureEntry> = { view: "custom", rows: "all", lines: { rel: true, map: true, src: false, cube: false }, status: true, orientation: "landscape" };
  const s2t: DocumentDefinition = {
    ...made,
    sections: made.sections.map((s): DocumentSection => (s.type === "diagrams" ? { ...s, options: { ...s.options, figures: (s.options.figures as FigureEntry[]).map((f) => ({ ...f, ...statuses })) } } : s)),
  };

  // the sign-off package (D-V2, D-S4): from the hand-over, in Polish, Learn: A's canvases
  const signoff = make(EXAMPLE_DOCUMENTS.signoff, "signoff", EXAMPLE_DOCUMENTS_AT.signoff, { baselineKey: EXAMPLE_HANDOVER.key }, baselineCanvases(contents.handover, [EXAMPLE_IDS.project("a")]), { language: "pl" });

  // slice 57 (D-S9 (b), Łukasz at the closing): the dictionary's and the sign-off package's figures of Overview: logical
  // model take «75 %, in parts», as a person would before the business or a client reads them: whole on one page their
  // names come out at 5.5 pt, under the documents' 6 pt; the specification's Topic: Statuses stays the one deliberate gap
  // (Figures, walk 2)
  const inParts = (doc: DocumentDefinition): DocumentDefinition => ({
    ...doc,
    sections: doc.sections.map((s): DocumentSection => {
      const figures = s.options.figures as FigureEntry[] | undefined;
      return figures?.length ? { ...s, options: { ...s.options, figures: figures.map((f) => ({ ...f, size: "75" as const })) } } : s;
    }),
  });
  db.document_definition.push(inParts(dictionary), inParts(signoff), s2t);
}
