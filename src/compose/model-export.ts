// The model export's composition (slice 61, D-T1, D-T11): InfoMapper's description with every module's section, the
// tables a snapshot reads for it, the file for one state, its text, its counts and its JSON Schema. The only code that
// names InfoCube's contribution; InfoMapper's export never does (AD-33). Pure: the route (step 3) reads the snapshot.

import { z } from "zod";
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
