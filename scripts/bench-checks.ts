// Benchmark (slice 20, step 2; Łukasz's step 1 answer 13; not part of `npm test`): the model checks and their index,
// built once per page, on a synthetic model of about 20,000 attributes (2,000 entities of 10 attributes, 2,000
// relationships, 3,000 copies with chains, wrong ways and missing relationships, duplicates, calculations, 3,000
// approved source mappings, 1,500 dimensional mappings), on "Performance test" and on the demo. The lookup is the
// requirement index's and the cube index the page's sections build: both timed apart. One warm-up, then 9 rounds;
// median, fastest, slowest. Bars (Łukasz, step 2's second round): the project home's whole computation, lines
// included, 50 ms in Node on the synthetic model; the marks and counts have no bar in Node; in Chromium (`bench-checks-browser.ts`) a reference of 25 ms, not a gate
// (slice 20's closing).
// "Performance test" and the demo are reported without a bar.
// Slice 63 (AC-9, D-S9): the synthetic model again with the preset «Data warehouse» and BK links (`synthetic({ naming:
// true })`): the home's whole computation within 60 ms, the BK and naming groups' own share within 10 ms; Performance
// test and the demo with the preset as a reference.
// Run: npx tsx scripts/bench-checks.ts

import { performance } from "node:perf_hooks";
import { addFullDemoData } from "../src/compose/seed";
import { DATA_WAREHOUSE_PRESET } from "../src/compose/naming";
import { buildSeed, SEED_IDS } from "../src/data/local/seed";
import { addLargeWorkspace, LARGE_IDS } from "../src/data/local/seed-large";
import { lookupModel } from "../src/domain/model/requirements";
import { cubeOf, homeOf, marksOf, prepare, type ChecksDb } from "./lib/checks-model";
import { synthetic, SYNTHETIC_WS } from "./lib/synthetic-checks";

const ROUNDS = 9;
/** The project home's whole computation, lines included, in Node (Łukasz, step 2's second round); the marks' bar is the browser's. */
const HOME_BAR = 50;
/** Slice 63 (D-S9): the home's whole computation with the preset and BK links on the synthetic model, and the two groups' share. */
const NAMING_HOME_BAR = 60;
const GROUPS_BAR = 10;
const ms = (v: number) => `${v.toFixed(1)} ms`;

function time(label: string, bar: number | null, run: () => unknown): void {
  run();
  const times: number[] = [];
  for (let i = 0; i < ROUNDS; i++) {
    const t = performance.now();
    run();
    times.push(performance.now() - t);
  }
  times.sort((a, b) => a - b);
  const median = times[Math.floor(ROUNDS / 2)]!;
  console.log(`  ${label}: median ${ms(median)}, fastest ${ms(times[0]!)}, slowest ${ms(times.at(-1)!)}${bar === null ? "" : `; bar ${ms(bar)} ${median <= bar ? "met" : "MISSED"}`}`);
}

function report(name: string, db: ChecksDb, ws: string, bar: number | null, project?: number) {
  const p = prepare(db, ws);
  const all = new Set(p.model.entities.map((e) => e.id));
  const canvas = new Set(p.model.entities.slice(0, 40).map((e) => e.id));
  const { checks, lines } = homeOf(p, null);
  console.log(`${name}: ${p.model.entities.length} entities, ${p.model.attributes.length} attributes, ${p.model.relationships.length} relationships, ${p.rows.cubeMappings.length} dimensional mappings`);
  console.log(`  lines: ${checks.count} (${checks.groups.map((g) => `${g.id} ${g.items.length}`).join(", ")}); ${JSON.stringify(lines).length.toLocaleString("en")} bytes as JSON`);
  time("lookup (the requirement index's, apart)", null, () => lookupModel(p.model));
  time("cube index (the page's sections', apart)", null, () => cubeOf(p.model, p.rows));
  time("marks and counts (a canvas after a write)", null, () => marksOf(p, canvas));
  time("the home, every entity in scope, lines included", bar, () => homeOf(p, all));
  if (project) time(`the home, a project of ${project} entities, lines included`, null, () => homeOf(p, new Set(p.model.entities.slice(0, project).map((e) => e.id))));
}

const synth = synthetic();
report("Synthetic", synth, SYNTHETIC_WS, HOME_BAR, 200);

// slice 63 (AC-9, D-S9): the synthetic model with the preset and BK links; the two new groups' own time is the home's
// with them less the home's with the rules and the links taken away (the same model otherwise)
const named = synthetic({ naming: true });
report("Synthetic with naming rules and BK links", named, SYNTHETIC_WS, NAMING_HOME_BAR, 200);
groupsShare(named, SYNTHETIC_WS);

/** Slice 63: the BK and naming groups' own time on the home, every entity in scope (bar 10 ms). */
function groupsShare(db: ChecksDb, ws: string) {
  const p = prepare(db, ws);
  const bare = { ...p, model: { ...p.model, namingRules: [], classificationLinks: [] } };
  const all = new Set(p.model.entities.map((e) => e.id));
  const median = (run: () => unknown) => {
    run();
    const t: number[] = [];
    for (let i = 0; i < ROUNDS; i++) {
      const s = performance.now();
      run();
      t.push(performance.now() - s);
    }
    return t.sort((a, b) => a - b)[Math.floor(ROUNDS / 2)]!;
  };
  const withGroups = median(() => homeOf(p, all));
  const without = median(() => homeOf(bare, all));
  const share = withGroups - without;
  console.log(`  the BK and naming groups' own time (home with them ${ms(withGroups)} less without ${ms(without)}): ${ms(share)}; bar ${ms(GROUPS_BAR)} ${share <= GROUPS_BAR ? "met" : "MISSED"}`);
}

const large = buildSeed() as ChecksDb;
addLargeWorkspace(large, new Date().toISOString());
report("Performance test", large, LARGE_IDS.workspace, null);

const demo = buildSeed() as ChecksDb;
addFullDemoData(demo);
report("Demo (Retail Co – DWH)", demo, SEED_IDS.wsRetailDwh, null);

// slice 63 (D-S9): Performance test and the demo with the preset, as a reference
const withPreset = (db: ChecksDb, ws: string): ChecksDb => {
  const at = new Date().toISOString();
  db.naming_rule = DATA_WAREHOUSE_PRESET.map((r, i) => ({ id: `01900000-0000-7000-8000-ee00000000${String(i).padStart(2, "0")}`, workspace_id: ws, version: 1, created_at: at, created_by: ws, updated_at: at, updated_by: ws, deleted_at: null, ...r }));
  return db;
};
report("Performance test with the preset", withPreset(large, LARGE_IDS.workspace), LARGE_IDS.workspace, null);
report("Demo with the preset", withPreset(demo, SEED_IDS.wsRetailDwh), SEED_IDS.wsRetailDwh, null);
