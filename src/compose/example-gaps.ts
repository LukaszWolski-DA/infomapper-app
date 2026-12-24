// The gaps the app's own rules find in the help's example (slice 48, step 2a; Łukasz's rule of 8 December 2026: only a
// gap named on its topic's page may stay). One reading of the example's rows, by the rules the pages use: the model
// checks of the project home with the whole workspace in scope (D-75, with InfoCube's), each project's model consistency
// (slice 7b), the requirements' coverage (D-31 at both levels, D-70), mappings and dimensional mappings not approved,
// logical attributes not mapped and dimensional attributes not fed (through calculations, D-73), and source columns no
// mapping reads and nobody marked Not needed. `tests/example-seed.test.ts` checks them against the deliberate ones;
// `scripts/example-gaps.ts` prints them. Pure: reads the rows it is given.

import { EXAMPLE_IDS } from "@/data/example/ids";
import { lineOf, modelChecks, type CheckInput } from "@/domain/model/checks";
import { countsAsMapped, derivationIndex } from "@/domain/model/derivations";
import { buildRequirementIndex } from "@/domain/model/requirement-index";
import { lookupModel, requirementCoverage } from "@/domain/model/requirements";
import { workspaceModelOf, type StoredRows } from "@/domain/model/workspace-model";
import { modelConsistency } from "@/domain/source-changes/consistency";
import { isMisplaced } from "@/domain/model/frames";
import { cubeIndex } from "@/modules/infocube/domain/keys";
import { cubeRequirementFeeds, mappingIndex } from "@/modules/infocube/domain/mappings";
import { cubePageRows } from "@/modules/infocube/domain/view";
import { unfinished } from "@/domain/model/unfinished";
import { cubeModuleChecks, moduleUnfinished } from "./checks";
import { DOCUMENT_SECTION_TYPES, DOCUMENT_TABLES, documentStateFor } from "./documents";
import { snapshotOfContent, type BaselineContent } from "@/domain/baseline/content";
import { workspaceSnapshotOf, type ModuleRowsOf } from "@/domain/model/workspace-model";
import type { ModuleTable } from "@/domain/types";
import { buildDocument } from "@/modules/infodocumenter/domain/document";
import type { DocumentDefinition } from "@/modules/infodocumenter/domain/types";
import type { ExampleDb } from "./tables";

export interface ExampleGaps {
  /** Model check lines: "{group title}: {name} — {detail}". */
  checks: string[];
  /** Slice 66: what is not finished yet, the whole workspace in scope: "{kind title}: {name}". */
  unfinished: string[];
  /** Model consistency lines: "{project}: {group title}: {name} ({meta})". */
  consistency: string[];
  /** Requirements not covered: "{key}: {item} {why}". */
  requirements: string[];
  /** "{inputs} → {Entity.attribute}: {status}", logical first, then dimensional. */
  notApproved: string[];
  /** Attributes not mapped (logical) or not fed (dimensional): "{Entity.attribute}". */
  notFed: string[];
  /** Source columns no mapping reads and nobody marked Not needed: "{TABLE.COLUMN}". */
  unreadColumns: string[];
  /** Each requirement's coverage, for the report: "{key}: {covered} of {total}". */
  coverage: string[];
  /**
   * Slice 56: the working layer's (Frames, Notes): a card in a frame it does not belong to, "{canvas}: {card} in the frame
   * {frame}" (the frame panel's `Doesn't belong here`), and an open note, "{canvas}: open note «{text}»".
   */
  canvas: string[];
  /**
   * Slice 57 (Help 4c): a document's figure whose names come out smaller than the document's smallest size, as the
   * editor's line under it says: "{document}: {canvas} — {the line}". Each document built as its page builds it, from its
   * model state (the live model, or its baseline's content when `baselines` holds it).
   */
  documents: string[];
}

export function exampleGaps(db: ExampleDb, baselines: Readonly<Record<string, BaselineContent>> = {}): ExampleGaps {
  const live = <R extends { deleted_at: string | null }>(rows: readonly R[]) => rows.filter((r) => r.deleted_at === null);
  const model = workspaceModelOf(db as unknown as StoredRows, EXAMPLE_IDS.workspace);
  const rows = cubePageRows(live(db.cube_entity), live(db.cube_measure), live(db.cube_key), live(db.cube_mapping), live(db.cube_mapping_input), live(db.cube_attribute));
  const feeds = cubeRequirementFeeds(mappingIndex({ entities: model.entities, attributes: model.attributes, cubeMappings: rows.cubeMappings as never, cubeMappingInputs: rows.cubeMappingInputs as never }), model.attributes);
  const lookup = lookupModel(model, feeds);
  const cube = cubeIndex({ entities: model.entities, attributes: model.attributes, relationships: model.relationships, cubeEntities: rows.cubeEntities as never, cubeMeasures: rows.cubeMeasures as never, cubeKeys: rows.cubeKeys as never });

  const entityName = new Map(model.entities.map((e) => [e.id, e.name]));
  const attribute = new Map(model.attributes.map((a) => [a.id, a]));
  const label = (id: string) => `${entityName.get(attribute.get(id)?.entity_id ?? "") ?? "?"}.${attribute.get(id)?.name ?? "?"}`;
  const column = new Map(model.sourceColumns.map((c) => [c.id, c]));
  const tableName = new Map(model.sourceTables.map((t) => [t.id, t.name]));
  const columnLabel = (id: string) => `${tableName.get(column.get(id)?.source_table_id ?? "") ?? "?"}.${column.get(id)?.name ?? "?"}`;

  const input: CheckInput = { model, lookup, scope: null };
  const checks = modelChecks(input, cubeModuleChecks(!!db.workspace[0]?.infocube, rows, input, cube)).groups.flatMap((g) =>
    g.items.map((item) => {
      const line = lineOf(item);
      return `${g.title}: ${line.name}${line.detail ? ` — ${line.detail}` : ""}`;
    }),
  );

  const lacking = unfinished(input, moduleUnfinished(!!db.workspace[0]?.infocube, rows, input)).flatMap((k) => k.items.map((i) => `${k.title}: ${i.text().name}`));

  const index = buildRequirementIndex(db.requirement, db.requirement_link, model, feeds);
  const consistency = live(db.project).flatMap((p) => {
    const canvasIds = db.project_canvas.filter((l) => l.project_id === p.id).sort((a, b) => a.sort_order - b.sort_order).map((l) => l.canvas_id);
    const items = live(db.canvas_item).filter((i) => canvasIds.includes(i.canvas_id));
    return modelConsistency(model, items, canvasIds, index, [], []).groups.flatMap((g) => g.lines.map((l) => `${p.name}: ${g.title}: ${l.name} (${l.meta})`));
  });

  const requirements: string[] = [];
  const coverage: string[] = [];
  for (const r of live(db.requirement)) {
    const c = requirementCoverage(r.id, db.requirement_link, model, feeds);
    coverage.push(`${r.key}: ${c.covered.length} of ${c.total}`);
    requirements.push(
      ...c.notApproved.map((id) => `${r.key}: ${label(id)} mapped, not approved`),
      ...c.notMapped.map((id) => `${r.key}: ${label(id)} not mapped`),
      ...c.entityGaps.map((id) => `${r.key}: ${entityName.get(id)} has no covered attribute`),
    );
  }

  const notApproved = [
    ...model.mappings.filter((m) => m.status !== "approved").map((m) => `${model.mappingInputs.filter((i) => i.mapping_id === m.id).map((i) => columnLabel(i.source_column_id)).join(" + ")} → ${label(m.attribute_id)}: ${m.status}`),
    ...live(db.cube_mapping).filter((m) => m.status !== "approved").map((m) => `${live(db.cube_mapping_input).filter((i) => i.mapping_id === m.id).map((i) => label(i.attribute_id)).join(" + ")} → ${label(m.attribute_id)}: ${m.status}`),
  ];

  const mapped = new Set(model.mappings.map((m) => m.attribute_id));
  const fed = new Set(live(db.cube_mapping).map((m) => m.attribute_id));
  const counts = countsAsMapped(derivationIndex(model.attributes, model.attributeInputs), (id) => mapped.has(id) || fed.has(id));
  const notFed = model.attributes.filter((a) => !counts(a.id)).map((a) => label(a.id)).sort();

  const read = new Set(model.mappingInputs.map((i) => i.source_column_id));
  const unreadColumns = model.sourceColumns.filter((c) => !read.has(c.id) && !c.not_needed).map((c) => columnLabel(c.id)).sort();

  const canvasName = new Map(live(db.canvas).map((c) => [c.id, c.name]));
  const entityConcept = new Map(model.entities.map((e) => [e.id, e.concept_id]));
  const tableSystem = new Map(model.sourceTables.map((t) => [t.id, t.source_system_id]));
  const canvas = [
    ...live(db.frame).flatMap((f) =>
      live(db.canvas_item)
        .filter((i) => i.frame_id === f.id && (i.entity_id || i.source_table_id))
        .filter((i) => isMisplaced(f, i.entity_id ? { entityConceptId: entityConcept.get(i.entity_id)! } : { sourceSystemId: tableSystem.get(i.source_table_id!)! }))
        .map((i) => `${canvasName.get(f.canvas_id)}: ${i.entity_id ? entityName.get(i.entity_id) : tableName.get(i.source_table_id!)} in the frame ${f.name}`),
    ),
    ...live(db.note).filter((n) => n.status === "open").map((n) => `${canvasName.get(n.canvas_id)}: open note «${n.body_text}»`),
  ];

  return { checks, unfinished: lacking, consistency, requirements, notApproved, notFed, unreadColumns, coverage, canvas, documents: documentGaps(db, baselines) };
}

/** Slice 57: the figures of the example's documents whose names are smaller than the document's smallest size. */
function documentGaps(db: ExampleDb, baselines: Readonly<Record<string, BaselineContent>>): string[] {
  const rows = db as unknown as StoredRows & Readonly<Record<string, readonly unknown[]>>;
  const modules = Object.fromEntries(DOCUMENT_TABLES.map((t) => [t, rows[t] ?? []])) as ModuleRowsOf<ModuleTable>;
  const live = workspaceSnapshotOf(rows, EXAMPLE_IDS.workspace, modules);
  if (!live) return [];
  const docs = (db as unknown as { document_definition: DocumentDefinition[] }).document_definition.filter((d) => d.deleted_at === null);
  const canvasName = new Map(db.canvas.map((c) => [c.id, c.name]));
  return docs.flatMap((doc) => {
    const content = doc.source_kind === "baseline" && doc.baseline_id ? baselines[doc.baseline_id] : undefined;
    if (doc.source_kind === "baseline" && !content) return [];
    const snapshot = content ? snapshotOfContent(content, live, DOCUMENT_TABLES) : live;
    const tree = buildDocument({ definition: doc, state: documentStateFor(snapshot), types: DOCUMENT_SECTION_TYPES, date: "", time: () => "" });
    const figures = doc.sections.flatMap((s) => (s.options.figures as { id: string; canvasId: string }[] | undefined) ?? []);
    return tree.figures
      .filter((f) => f.summary.includes(" · smaller than "))
      .map((f) => `${doc.name}: ${canvasName.get(figures.find((x) => x.id === f.entryId)?.canvasId ?? "") ?? f.caption} — ${f.summary}`);
  });
}
