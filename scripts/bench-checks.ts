// Benchmark (slice 20, step 2; Łukasz's step 1 answer 13; not part of `npm test`): the model checks and their index,
// built once per page, on a synthetic model of about 20,000 attributes (2,000 entities of 10 attributes, 2,000
// relationships, 3,000 copies with chains, wrong ways and missing relationships, duplicates, calculations, 3,000
// approved source mappings, 1,500 dimensional mappings), on "Performance test" and on the demo. The lookup is the
// requirement index's and the cube index the page's sections build: both timed apart. One warm-up, then 9 rounds;
// median, fastest, slowest. Bars (Łukasz, step 2's second round): the project home's whole computation, lines
// included, 50 ms in Node on the synthetic model; the marks and counts have no bar in Node; in Chromium (`bench-checks-browser.ts`) a reference of 25 ms, not a gate
// (slice 20's closing).
// "Performance test" and the demo are reported without a bar.
// Slice 63 (AC-9, D-S11's outcome): the synthetic model again with the preset «Data warehouse» and BK links
// (`synthetic({ naming: true })`), a worst case: the BK and naming groups' own time within 30 ms, the home within +40 ms
// of the same model without the rules and links and under 100 ms, in one sitting; Performance test and the demo with
// the preset as reference figures.
// Slice 66 (D-S10): the synthetic model now holds slice 66's cases too, so the bars above became reference figures; the
// gate is `scripts/bench-checks-against.ts`, which runs an earlier version in turns with this one.
// Run: npx tsx scripts/bench-checks.ts

import { performance } from "node:perf_hooks";
import { addFullDemoData } from "../src/compose/seed";
import { DATA_WAREHOUSE_PRESET } from "../src/compose/naming";
import { buildSeed, SEED_IDS } from "../src/data/local/seed";
import { addLargeWorkspace, LARGE_IDS } from "../src/data/local/seed-large";
import { lookupModel } from "../src/domain/model/requirements";
import { infoMapperGroups } from "../src/domain/model/checks";
import { cubeOf, homeOf, marksOf, prepare, type ChecksDb } from "./lib/checks-model";
import { synthetic, SYNTHETIC_WS } from "./lib/synthetic-checks";

const ROUNDS = 9;
/** The project home's whole computation, lines included, in Node (Łukasz, step 2's second round); the marks' bar is the browser's. */
const HOME_REFERENCE = 50;
/**
 * Slice 63 (D-S11's outcome, Łukasz), references since slice 66: on the synthetic model, a worst case (a quarter of its names
 * broken), measured in one sitting with and without the rules: the two groups' own time within 30 ms; the home within
 * +40 ms of the same model without them and under 100 ms in total.
 */
const GROUPS_REFERENCE = 30;
const HOME_DELTA_REFERENCE = 40;
const HOME_TOTAL_REFERENCE = 100;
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
  console.log(`  ${label}: median ${ms(median)}, fastest ${ms(times[0]!)}, slowest ${ms(times.at(-1)!)}${bar === null ? "" : `; reference ${ms(bar)}`}`);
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
report("Synthetic", synth, SYNTHETIC_WS, HOME_REFERENCE, 200);

// slice 63 (AC-9, D-S9): the synthetic model with the preset and BK links; the two new groups' own time is the home's
// with them less the home's with the rules and the links taken away (the same model otherwise)
const named = synthetic({ naming: true });
report("Synthetic with naming rules and BK links", named, SYNTHETIC_WS, null, 200);
groupsShare(named, SYNTHETIC_WS);

/**
 * Slice 63 (D-S11): on the same model in the same sitting, with and without the rules and the BK links: the two groups'
 * own time (InfoMapper's groups with them less without) and the whole home, lines included, against the home without.
 */
function groupsShare(db: ChecksDb, ws: string) {
  const p = prepare(db, ws);
  const bare = { ...p, model: { ...p.model, namingRules: [], classificationLinks: [] } };
  const all = new Set(p.model.entities.map((e) => e.id));
  const median = (run: () => unknown) => {
    for (let i = 0; i < 3; i++) run();
    const t: number[] = [];
    for (let i = 0; i < 15; i++) {
      const s = performance.now();
      run();
      t.push(performance.now() - s);
    }
    return t.sort((a, b) => a - b)[7]!;
  };
  const groups = (model: typeof p.model) => () => infoMapperGroups({ model, lookup: p.lookup, scope: all });
  // interleaved, so the laptop's drift falls on both sides alike
  const gWith = median(groups(p.model)), gWithout = median(groups(bare.model));
  const hWith = median(() => homeOf(p, all)), hWithout = median(() => homeOf(bare, all));
  const g = gWith - gWithout, h = hWith - hWithout;
  console.log(`  the BK and naming groups' own time (InfoMapper's groups ${ms(gWith)} with, ${ms(gWithout)} without): ${ms(g)}; reference ${ms(GROUPS_REFERENCE)}`);
  console.log(`  the home with the rules against without (${ms(hWith)} against ${ms(hWithout)}): +${ms(h)}; reference +${ms(HOME_DELTA_REFERENCE)}`);
  console.log(`  the home with the rules in total: ${ms(hWith)}; reference ${ms(HOME_TOTAL_REFERENCE)}`);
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
