// The help's example, InfoDocumenter's part (fix/help-1-content, decision (a) 3; Q6 of its step 1): the example
// organization's licence, InfoDocumenter on in "Example – Bike rental", and one shared document, "Data dictionary for the
// business", made by Alex from its preset as New document makes it, its Model state the baseline "Stage 1 sign-off"
// (D-88). Run after the baseline by `buildExample` (`src/compose/example-seed.ts`), which passes the section kinds, so
// this module names no other.

import { EXAMPLE_AT, EXAMPLE_BASELINE, EXAMPLE_IDS, EXAMPLE_PEOPLE, exampleId } from "@/data/example/ids";
import type { DevDb } from "@/data/local/schema";
import type { DocumentSectionKind } from "@/domain/document/sections";
import { diagramCanvases } from "../domain/figures";
import { presetOf, presetSections } from "../domain/presets";
import { defaultStyle } from "../domain/style";
import type { DocumentDefinition } from "../domain/types";

/** The example's one document: its key and name (the preset's label). */
export const EXAMPLE_DOCUMENT = { key: "infodoc:document:dictionary", name: "Data dictionary for the business" } as const;

export function addExampleDocument(db: DevDb & { document_definition: DocumentDefinition[] }, kinds: Iterable<DocumentSectionKind>): void {
  const ws = EXAMPLE_IDS.workspace;
  const workspace = db.workspace.find((w) => w.id === ws);
  if (!workspace) throw new Error("Example: no workspace");
  const alex = EXAMPLE_PEOPLE.alex.id;
  const at = EXAMPLE_BASELINE.documentAt;
  db.organization_licence.push({ id: exampleId("infodoc:licence"), version: 1, created_at: EXAMPLE_AT, created_by: alex, updated_at: EXAMPLE_AT, updated_by: alex, deleted_at: null, organization_id: EXAMPLE_IDS.organization, module: "infodoc" });
  workspace.infodoc = true;

  const p = presetOf("dictionary");
  const projects = db.project.filter((x) => x.workspace_id === ws && x.deleted_at === null);
  // slice 56 (D-T7): not the live canvas GDPR-3, made on 9 December: the document is drawn from Stage 1 sign-off, which
  // holds no label (a label canvas from a baseline is not drawn) and not that canvas
  const canvases = db.canvas.filter((c) => c.workspace_id === ws && c.deleted_at === null && c.live_label_id === null);
  const links = db.project_canvas.filter((l) => l.workspace_id === ws);
  let n = 0;
  db.document_definition.push({
    id: exampleId(EXAMPLE_DOCUMENT.key),
    workspace_id: ws,
    version: 1,
    created_at: at,
    created_by: alex,
    updated_at: at,
    updated_by: alex,
    deleted_at: null,
    name: EXAMPLE_DOCUMENT.name,
    author_id: alex,
    shared: true,
    audience: p.audience,
    preset: "dictionary",
    source_kind: "baseline",
    baseline_id: exampleId(EXAMPLE_BASELINE.key),
    scope: { projects: [], concepts: [], logical: true, dimensional: true, mappings: p.mappings },
    cover: { title: null, subtitle: null, version: null, status: null, preparedBy: null },
    style: defaultStyle({ watermark: p.watermark }),
    sections: presetSections(p, [...kinds], workspace, () => exampleId(`${EXAMPLE_DOCUMENT.key}:section:${n++}`), diagramCanvases(projects, links, [], canvases)),
  });
}
