// Slice 66 (AC-7): the lines today's 13 model check groups gave before the slice, on the demo and the help's example, the
// whole model in scope, against `tests/lib/fixtures/check-lines-before-66.json`. The fixture was written once with `dev`'s
// code at 4b8d724b, before a rule or a seed changed, by `checkLinesOf` itself; it is not rebuilt.

import { createHash } from "node:crypto";
import { cubeModuleChecks, moduleUnfinished } from "@/compose/checks";
import { DATA_WAREHOUSE_PRESET } from "@/compose/naming";
import { addNewestDemoData } from "@/compose/seed";
import type { DevDb } from "@/data/local/schema";
import { buildSeed, SEED_IDS } from "@/data/local/seed";
import { EXAMPLE_IDS } from "@/data/example/ids";
import exampleSeed from "@/data/example/example-db.json";
import type { InfoCubeDb } from "@/modules/infocube/data/tables";
import { cubeRequirementFeeds, mappingIndex } from "@/modules/infocube/domain/mappings";
import { cubePageRows } from "@/modules/infocube/domain/view";
import { lineOf, modelChecks, type CheckInput } from "@/domain/model/checks";
import { lookupModel } from "@/domain/model/requirements";
import { unfinished } from "@/domain/model/unfinished";
import { workspaceModelOf, type StoredRows } from "@/domain/model/workspace-model";
import { synthetic, SYNTHETIC_WS } from "../../scripts/lib/synthetic-checks";

export type CheckDb = DevDb & InfoCubeDb;
/** The groups the app had before slice 66, in their order. */
export const GROUPS_BEFORE_66 = ["wrong", "feeds", "unkval", "dup", "calc", "lost", "norel", "nokey", "bk", "names", "facts", "nounk", "under"];

/** What the checks read of a workspace of a data file, the whole model in scope. */
export function checkInputOf(db: CheckDb, ws: string) {
  const of = <R extends { deleted_at: string | null; workspace_id: string }>(rows: readonly R[] | undefined) => (rows ?? []).filter((r) => r.deleted_at === null && r.workspace_id === ws);
  const model = workspaceModelOf(db as unknown as StoredRows, ws);
  const rows = cubePageRows(of(db.cube_entity), of(db.cube_measure), of(db.cube_key), of(db.cube_mapping), of(db.cube_mapping_input), of(db.cube_attribute));
  const feeds = cubeRequirementFeeds(mappingIndex({ entities: model.entities, attributes: model.attributes, cubeMappings: rows.cubeMappings as never, cubeMappingInputs: rows.cubeMappingInputs as never }), model.attributes);
  const input: CheckInput = { model, lookup: lookupModel(model, feeds), scope: null };
  return { input, rows, on: !!db.workspace.find((w) => w.id === ws)?.infocube };
}

export interface GroupLines {
  id: string;
  title: string;
  hint: string;
  high: boolean;
  /** "{what it opens} · {name} · {detail}", sorted: some seeds' ids, and so the lines' order, are random. */
  lines: string[];
}

export function checkLinesOf(db: CheckDb, ws: string): GroupLines[] {
  const { input, rows, on } = checkInputOf(db, ws);
  return modelChecks(input, cubeModuleChecks(on, rows, input)).groups.map((g) => ({
    id: g.id,
    title: g.title,
    hint: g.hint,
    high: g.high,
    lines: g.items.map(lineOf).map((l) => `${l.go.t} · ${l.name} · ${l.detail}`).sort(),
  }));
}

export function newestDemo(): CheckDb {
  const db = buildSeed() as CheckDb;
  addNewestDemoData(db);
  return db;
}

/** The preset «Data warehouse» written into a file's workspace, so the naming group has lines. */
export function withNamingPreset(db: CheckDb, ws: string): CheckDb {
  const at = "2026-12-24T00:00:00.000Z";
  const rules = DATA_WAREHOUSE_PRESET.map((r, i) => ({ id: `01900000-0000-7000-8000-ee00000000${String(i).padStart(2, "0")}`, workspace_id: ws, version: 1, created_at: at, created_by: ws, updated_at: at, updated_by: ws, deleted_at: null, ...r }));
  return { ...db, naming_rule: rules };
}

export const linesOfSeeds = (): Record<string, GroupLines[]> => {
  const demo = SEED_IDS.wsRetailDwh, example = EXAMPLE_IDS.workspace;
  return {
    plain: checkLinesOf(buildSeed() as CheckDb, demo),
    demo: checkLinesOf(newestDemo(), demo),
    "demo with the naming preset": checkLinesOf(withNamingPreset(newestDemo(), demo), demo),
    example: checkLinesOf(exampleSeed as unknown as CheckDb, example),
    "example with the naming preset": checkLinesOf(withNamingPreset(exampleSeed as unknown as CheckDb, example), example),
  };
};

// ---- slice 66's reference: every group and "Not finished yet", written before the rules were made cheaper ----

const parts = (refs: readonly { t: string }[]) => refs.map((r) => r.t).join("+");

/** Every line of every group and unfinished kind on a seed, sorted, with what it opens, its panels and its marks. */
export function referenceOf(db: CheckDb, ws: string): Record<string, string[]> {
  const { input, rows, on } = checkInputOf(db, ws);
  const out: Record<string, string[]> = {};
  for (const g of modelChecks(input, cubeModuleChecks(on, rows, input)).groups) out[g.id] = g.items.map(lineOf).map((l) => `${l.name} · ${l.detail} · opens ${l.go.t}, panels ${parts(l.panels)}, marks ${parts(l.marks)}`).sort();
  for (const k of unfinished(input, moduleUnfinished(on, rows, input))) out[`unfinished:${k.id}`] = k.items.map((i) => ({ i, l: i.text() })).map(({ i, l }) => `${l.name} · ${l.detail} · opens ${i.go.t}`).sort();
  return out;
}

export const referenceOfSeeds = () => ({
  plain: referenceOf(buildSeed() as CheckDb, SEED_IDS.wsRetailDwh),
  demo: referenceOf(newestDemo(), SEED_IDS.wsRetailDwh),
  example: referenceOf(exampleSeed as unknown as CheckDb, EXAMPLE_IDS.workspace),
});

/** The synthetic model's lines in their order with every id (its ids are fixed): the whole text per group. */
export function syntheticLines(): Record<string, string> {
  const { input, rows, on } = checkInputOf(Object.assign({ stereotype: [] }, synthetic({ naming: true })) as CheckDb, SYNTHETIC_WS);
  const out: Record<string, string> = {};
  for (const g of modelChecks(input, cubeModuleChecks(on, rows, input)).groups) out[g.id] = g.items.map((i) => JSON.stringify([i.text(), i.go, i.panels, i.marks, i.entities])).join("\n");
  for (const k of unfinished(input, moduleUnfinished(on, rows, input))) out[`unfinished:${k.id}`] = k.items.map((i) => JSON.stringify([i.text(), i.go, i.entities])).join("\n");
  return out;
}

/** The synthetic lines are 27,000: the fixture keeps each group's count and SHA-256. */
export const syntheticHashes = () => Object.fromEntries(Object.entries(syntheticLines()).map(([id, text]) => [id, `${text.split("\n").length} ${createHash("sha256").update(text).digest("hex")}`]));
