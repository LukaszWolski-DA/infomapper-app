// Slice 61's test data: the demo, the example and Performance test as snapshots the model export reads, and the example's
// baselines read back as the route will read them (`snapshotOfContent`). Shared by the unit tests and `formats:build`.

import { STORE_SCHEMA } from "@/compose";
import { buildExample } from "@/compose/example-seed";
import { MODEL_EXPORT_TABLES, modelExportFile } from "@/compose/model-export";
import { addSeedDemoData } from "@/compose/seed";
import type { DevDb } from "@/data/local/schema";
import { buildSeed, SEED_IDS } from "@/data/local/seed";
import { addLargeWorkspace, LARGE_IDS } from "@/data/local/seed-large";
import { EXAMPLE_IDS, EXAMPLE_BASELINE, exampleId } from "@/data/example/ids";
import { snapshotOfContent } from "@/domain/baseline/content";
import type { ExportState } from "@/domain/export/write";
import { workspaceSnapshotOf, type StoredRows, type WorkspaceSnapshot } from "@/domain/model/workspace-model";
import type { ModuleTable } from "@/domain/types";

export const LIVE: ExportState = { kind: "live", changedAt: "2026-12-17T08:00:00.000Z" };

/** The demo as the seed writes it (the star, its derivations, the documents). */
export function demoDb(change?: (db: DevDb) => void): DevDb {
  const db = buildSeed(new Date("2026-11-21T08:00:00Z"));
  addSeedDemoData(db, "2026-11-21T08:00:00.000Z");
  change?.(db);
  return db;
}

/** The demo with "Performance test" beside it. */
export function largeDb(): DevDb {
  const db = demoDb();
  addLargeWorkspace(db, "2026-11-21T08:00:00.000Z", STORE_SCHEMA);
  return db;
}

export const snapshotOf = (db: unknown, workspaceId: string): WorkspaceSnapshot<ModuleTable> => {
  const rows = db as StoredRows & Record<string, unknown[]>;
  const modules = Object.fromEntries(MODEL_EXPORT_TABLES.map((t) => [t, rows[t] ?? []]));
  const snapshot = workspaceSnapshotOf<ModuleTable>(rows, workspaceId, modules as never);
  if (!snapshot) throw new Error(`no workspace ${workspaceId}`);
  return snapshot;
};

export const DEMO_WS = SEED_IDS.wsRetailDwh;
export const LARGE_WS = LARGE_IDS.workspace;
export const EXAMPLE_WS = EXAMPLE_IDS.workspace;

/** The example's live model and its baseline "Stage 1 sign-off", as the route will read them. */
export function exampleStates() {
  const { db, baselines } = buildExample();
  const live = snapshotOf(db, EXAMPLE_WS);
  const id = exampleId(EXAMPLE_BASELINE.key);
  const content = baselines[id]!;
  const stage1 = snapshotOfContent(content, { workspace: live.workspace, organization: live.organization, people: live.people }, MODEL_EXPORT_TABLES);
  const state: ExportState = { kind: "baseline", changedAt: EXAMPLE_BASELINE.at, id, name: EXAMPLE_BASELINE.name, note: EXAMPLE_BASELINE.note };
  return { db, live, stage1, stage1State: state };
}

/** The example's live file, as `docs/formats/model-v1.example.yaml` holds it. */
export const exampleFile = () => modelExportFile(exampleStates().live, { kind: "live", changedAt: "2026-12-09T12:00:00.000Z" });
