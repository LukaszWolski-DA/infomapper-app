// The model export's composition (slice 61, D-T1, D-T11): InfoMapper's description with every module's section, the
// tables a snapshot reads for it, the file for one state, its text, its counts and its JSON Schema. The only code that
// names InfoCube's contribution; InfoMapper's export never does (AD-33). `readModelExport` reads one state through the
// store, as `documentModel` does (D-T2); the rest is pure.

import { z } from "zod";
import type { DataStore } from "@/data/ports";
import { CONTENT_TABLES, snapshotOfContent } from "@/domain/baseline/content";
import type { Uuid } from "@/domain/ids";
import type { Workspace } from "@/domain/types";
import { canonical, fileText, modelFile, type ExportFormat, type ExportState } from "@/domain/export/write";
import { CORE_SHAPE, SCHEMA_ID } from "@/domain/export/model-v1";
import type { ModelExportContribution } from "@/domain/export/contribution";
import type { WorkspaceSnapshot } from "@/domain/model/workspace-model";
import type { ModuleTable } from "@/domain/types";
import { CUBE_MODEL_EXPORT } from "@/modules/infocube/domain/model-export";

/** Every module's contribution, in the order their sections follow `projects`. */
export const MODEL_EXPORTS: readonly ModelExportContribution[] = [CUBE_MODEL_EXPORT as unknown as ModelExportContribution];

/** The module tables a snapshot for the export reads. */
export const MODEL_EXPORT_TABLES: readonly ModuleTable[] = [...new Set(MODEL_EXPORTS.flatMap((c) => c.tables))];

/** The whole description: InfoMapper's sections, then each module's, optional, under its key. */
export const ModelV1 = z.object({ ...CORE_SHAPE, ...Object.fromEntries(MODEL_EXPORTS.map((c) => [c.key, c.shape.optional()])) }).loose();

/** The file's object for one state, in its canonical form. */
export function modelExportFile(snapshot: WorkspaceSnapshot<ModuleTable>, state: ExportState): Record<string, unknown> {
  return canonical(ModelV1, modelFile({ snapshot, state, contributions: MODEL_EXPORTS })) as Record<string, unknown>;
}

export const modelExportText = (file: Record<string, unknown>, format: ExportFormat): string => fileText(file, format);

/** What the dialog counts (AC-2): from the file itself, so the counts always match what is downloaded. */
export interface ModelExportCounts {
  readonly concepts: number;
  readonly entities: number;
  readonly attributes: number;
  readonly relationships: number;
  readonly systems: number;
  readonly tables: number;
  readonly columns: number;
  readonly mappings: number;
  readonly requirements: number;
  /** A module's counts while it is on (InfoCube: facts and dimensions). */
  readonly modules: Readonly<Record<string, number>>;
}

const list = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? (v as Record<string, unknown>[]) : []);

export function modelExportCounts(file: Record<string, unknown>): ModelExportCounts {
  const entities = list(file.entities);
  const systems = list((file.sources as Record<string, unknown> | undefined)?.systems);
  const tables = systems.flatMap((s) => list(s.tables));
  const modules: Record<string, number> = {};
  for (const c of MODEL_EXPORTS) if (file[c.key]) Object.assign(modules, c.counts(file[c.key] as Record<string, unknown>));
  return {
    concepts: list(file.concepts).length,
    entities: entities.length,
    attributes: entities.reduce((n, e) => n + list(e.attributes).length, 0),
    relationships: list(file.relationships).length,
    systems: systems.length,
    tables: tables.length,
    columns: tables.reduce((n, t) => n + list(t.columns).length, 0),
    mappings: list(file.mappings).length,
    requirements: list(file.requirements).length,
    modules,
  };
}

/** The JSON Schema of `model/v1` (draft 2020-12), as the app writes and serves it, and as `docs/formats/` holds it. */
export function modelExportSchema(): Record<string, unknown> {
  const schema = z.toJSONSchema(ModelV1, { target: "draft-2020-12", io: "input" }) as Record<string, unknown>;
  const { $schema, ...rest } = schema;
  return { $schema, $id: SCHEMA_ID, title: "InfoMapper model/v1", description: "One workspace's model, exported by InfoMapper (docs/formats/model-v1.md).", ...rest };
}

export const modelExportSchemaText = (): string => `${JSON.stringify(modelExportSchema(), null, 2)}\n`;

// ---- one state through the store (step 3, D-T2) ----

/** The tables whose change log entries move a live file's `changed_at` (§12): the model's, requirements', a module's while on. */
export function changedAtTables(snapshot: WorkspaceSnapshot<ModuleTable>): string[] {
  const { model, ...rest } = CONTENT_TABLES;
  const core = [...Object.values(model), rest.requirements, rest.requirementLinks];
  return [...core, ...MODEL_EXPORTS.filter((c) => c.on(snapshot)).flatMap((c) => c.tables)];
}

/**
 * Without a counting change log entry (a seeded workspace has none): the newest `updated_at` of the live rows the file is
 * built from. Never later than a change the log would give.
 */
export function newestRow(snapshot: WorkspaceSnapshot<ModuleTable>): string {
  let latest = snapshot.workspace.created_at;
  const see = (rows: readonly { updated_at?: string; deleted_at?: string | null }[]) => {
    for (const r of rows) if (r.deleted_at === null && r.updated_at && r.updated_at > latest) latest = r.updated_at;
  };
  for (const rows of Object.values(snapshot.model)) if (Array.isArray(rows)) see(rows as never);
  see(snapshot.requirements);
  see(snapshot.requirementLinks);
  see(snapshot.projects);
  for (const c of MODEL_EXPORTS) if (c.on(snapshot)) for (const t of c.tables) see(((snapshot.modules as Record<string, unknown>)[t] ?? []) as never);
  return latest;
}

/** What one export reads: the file, and the baseline it describes (its name and time for the file name), or null. */
export interface ModelExportRead {
  readonly file: Record<string, unknown>;
  readonly baseline: { readonly id: Uuid; readonly name: string; readonly created_at: string } | null;
}

/**
 * The file of one state: `live`, or a live baseline's id. Live: one `store.snapshot` with the contributions' tables and
 * `changed_at` from the change log (`changeEvents.latestOf`). A baseline: its content read back as a snapshot
 * (`snapshotOfContent`) with today's workspace row and organization, no people (the file names none); `changed_at` its
 * time. Null when the workspace or the baseline is not there.
 */
export async function readModelExport(store: DataStore, workspace: Workspace, state: "live" | Uuid): Promise<ModelExportRead | null> {
  if (state === "live") {
    const snapshot = await store.snapshot(workspace.id, MODEL_EXPORT_TABLES);
    if (!snapshot) return null;
    const changedAt = (await store.changeEvents.latestOf(workspace.id, changedAtTables(snapshot))) ?? newestRow(snapshot);
    return { file: modelExportFile(snapshot, { kind: "live", changedAt }), baseline: null };
  }
  const baseline = (await store.baselines.list(workspace.id)).find((b) => b.id === state);
  if (!baseline) return null;
  const [content, organization] = await Promise.all([store.baselines.content(workspace.id, baseline.id), store.organizations.get(workspace.organization_id)]);
  if (!content) return null;
  const snapshot = snapshotOfContent(content, { workspace, organization, people: [] }, MODEL_EXPORT_TABLES);
  const file = modelExportFile(snapshot, { kind: "baseline", changedAt: baseline.created_at, id: baseline.id, name: baseline.name, note: baseline.note });
  return { file, baseline: { id: baseline.id, name: baseline.name, created_at: baseline.created_at } };
}
