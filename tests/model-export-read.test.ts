// Slice 61, step 3: the route's read (`readModelExport`) through the local adapter over a seeded data file, as the dev
// server runs it: the live model with `changed_at` from the change log (§12) and, without a counting entry, from the rows;
// a baseline's content with its own time; a write of the model moves `changed_at`, a card moved does not.

import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { STORE_SCHEMA } from "@/compose";
import { modelExportCounts, modelExportFile, readModelExport } from "@/compose/model-export";
import { addSeedDemoData } from "@/compose/seed";
import { resetDevData } from "@/data/local/dev-data";
import { createLocalDataStore } from "@/data/local/store";
import { SEED_IDS } from "@/data/local/seed";
import { buildWriteSet } from "@/domain/changes";
import { uuidv7 } from "@/domain/ids";
import type { CanvasItem, Entity, Workspace } from "@/domain/types";

const WS = SEED_IDS.wsRetailDwh;

describe("readModelExport over the local adapter (slice 61, step 3)", () => {
  let dir: string;
  let file: string;
  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), "model-export-"));
    file = path.join(dir, "db.json");
    await resetDevData(file, addSeedDemoData);
  });
  afterEach(() => rm(dir, { recursive: true, force: true }));

  const store = () => createLocalDataStore(file, STORE_SCHEMA);
  const workspace = async () => (await store().workspaces.get(WS)) as Workspace;
  const write = async (table: "entity" | "canvas_item", change: (row: never) => object, pick: (rows: never[]) => never) => {
    const s = store();
    const rows = table === "entity" ? await s.model.load(WS).then((m) => m.entities) : await s.canvasItems.list(WS);
    const before = pick(rows as never[]) as Entity | CanvasItem;
    const now = new Date(Date.now() + 60_000).toISOString();
    const row = { ...before, ...change(before as never), version: before.version + 1, updated_at: now, updated_by: SEED_IDS.userLukasz };
    const applied = await s.apply(buildWriteSet({ actorId: SEED_IDS.userLukasz, now, newId: () => uuidv7() }, WS, [{ kind: "update", table, before, row } as never]));
    if (!applied.ok) throw new Error(applied.error.message);
    return now;
  };

  it("the live model: the snapshot's file, its counts; changed_at from the rows while the log has no counting entry", async () => {
    const read = (await readModelExport(store(), await workspace(), "live"))!;
    expect(read.baseline).toBeNull();
    const snapshot = (await store().snapshot(WS, ["cube_entity", "cube_measure", "cube_key", "cube_mapping", "cube_mapping_input", "cube_attribute"]))!;
    const changedAt = (read.file.state as { changed_at: string }).changed_at;
    expect(read.file).toEqual(modelExportFile(snapshot, { kind: "live", changedAt }));
    expect(modelExportCounts(read.file).modules.facts).toBeGreaterThan(0);
  });

  it("a model write moves changed_at to its time; a card moved and resized does not", async () => {
    const at = await write("entity", (e: Entity) => ({ alias: `${e.name} alias` }), (rows: Entity[]) => rows.find((e) => e.model_level === "logical")! as never);
    const after = (await readModelExport(store(), await workspace(), "live"))!;
    expect((after.file.state as { changed_at: string }).changed_at).toBe(at);
    await write("canvas_item", (i: CanvasItem) => ({ x: i.x + 300, width: 333 }), (rows: CanvasItem[]) => rows[0]! as never);
    const moved = (await readModelExport(store(), await workspace(), "live"))!;
    expect(moved.file).toEqual(after.file);
  });

  it("a baseline: its content, named in the head with its time; another workspace's or no baseline: null", async () => {
    const [baseline] = await store().baselines.list(WS);
    const read = (await readModelExport(store(), await workspace(), baseline!.id))!;
    expect(read.baseline).toEqual({ id: baseline!.id, name: baseline!.name, created_at: baseline!.created_at });
    expect(read.file.state).toMatchObject({ kind: "baseline", changed_at: baseline!.created_at, name: baseline!.name, id: baseline!.id });
    expect(await readModelExport(store(), await workspace(), uuidv7())).toBeNull();
  });
});
