// Benchmark (slice 64, AC-9; acceptance doc § 10, Łukasz's answers to step 1; not part of `npm test`): «Add context…»'s
// cost, on D-75's synthetic model (about 2,000 entities, 20,000 attributes, 3,000 mappings, 1,500 dimensional mappings)
// with 500 requirements and 3,000 links added, and on "Performance test" with its own requirements. The page's
// requirement index is there already; the dialog builds AD-42's lineage index when it opens and the plan on every option
// change. One warm-up, then 20 rounds; median, fastest, slowest. Bars:
// - the dialog opens (`lineageIndex` + the default plan of the busiest entity): 100 ms synthetic, 30 ms Performance test;
// - one option change (the plan only, the worst options: Source to target, the whole chain, related, through its
//   lineage): 16 ms on both;
// - the placement of the largest plan (at most 200 cards), among 300 cards already there: 30 ms on both.
// Run: npx tsx scripts/bench-canvas-context.ts

import { performance } from "node:perf_hooks";
import { buildSeed } from "../src/data/local/seed";
import { addLargeWorkspace, LARGE_IDS } from "../src/data/local/seed-large";
import { contextLayout } from "../src/domain/canvas/context";
import { CARD_W, type Rect } from "../src/domain/canvas/geometry";
import type { Uuid } from "../src/domain/ids";
import { CONTEXT_MAX_CARDS, contextDefaults, contextGroups, type ContextInput, type ContextOptions } from "../src/domain/model/context";
import { isLogical } from "../src/domain/model/levels";
import { lineageIndex } from "../src/domain/model/lineage";
import { buildRequirementIndex } from "../src/domain/model/requirement-index";
import type { Requirement, RequirementLink } from "../src/domain/types";
import { cubeRequirementFeeds, mappingIndex } from "../src/modules/infocube/domain/mappings";
import { cubePageRows } from "../src/modules/infocube/domain/view";
import { modelOf, type ChecksDb } from "./lib/checks-model";
import { synthetic, SYNTHETIC_WS } from "./lib/synthetic-checks";

const ROUNDS = 20;
const ms = (v: number) => `${v.toFixed(1)} ms`;
const WORST: ContextOptions = { lineage: "both", far: "chain", related: true, requirements: "lineage" };

function time(label: string, bar: number, run: () => unknown): boolean {
  run();
  const t: number[] = [];
  for (let i = 0; i < ROUNDS; i++) {
    const s = performance.now();
    run();
    t.push(performance.now() - s);
  }
  t.sort((a, b) => a - b);
  const median = t[Math.floor(ROUNDS / 2)]!;
  const met = median <= bar;
  console.log(`  ${label}: median ${ms(median)}, fastest ${ms(t[0]!)}, slowest ${ms(t.at(-1)!)}; bar ${ms(bar)} ${met ? "met" : "MISSED"}`);
  return met;
}

const of = <T extends { deleted_at: string | null; workspace_id: string }>(rows: readonly T[] | undefined, ws: Uuid) => (rows ?? []).filter((r) => r.deleted_at === null && r.workspace_id === ws);

/** 500 requirements and 3,000 links to entities and attributes, spread evenly (the synthetic model has none). */
function syntheticRequirements(db: ChecksDb, ws: Uuid) {
  const at = "2026-12-18T10:00:00.000Z";
  const std = (id: string) => ({ id, workspace_id: ws, version: 1, created_at: at, created_by: ws, updated_at: at, updated_by: ws, deleted_at: null });
  const requirements: Requirement[] = Array.from({ length: 500 }, (_, i) => ({
    ...std(`01900000-0000-7000-8000-ab${String(i).padStart(10, "0")}`),
    key: `REQ-${i + 1}`, kind: "data", name: `Requirement ${i + 1}`, description_html: null, description_text: null, expression: null,
    severity: null, status: "draft", priority: "should", owner_name: null, external_ref: null, parent_id: null,
  }));
  const entities = of(db.entity, ws);
  const attributes = of(db.attribute, ws);
  const links: RequirementLink[] = Array.from({ length: 3000 }, (_, i) => {
    const entity = i % 2 === 0;
    return {
      ...std(`01900000-0000-7000-8000-ac${String(i).padStart(10, "0")}`),
      requirement_id: requirements[i % requirements.length]!.id,
      entity_id: entity ? entities[(i * 7) % entities.length]!.id : null,
      attribute_id: entity ? null : attributes[(i * 13) % attributes.length]!.id,
      mapping_id: null, source_table_id: null, source_column_id: null,
    };
  });
  return { requirements, links };
}

function report(name: string, db: ChecksDb, ws: Uuid, requirements: readonly Requirement[], links: readonly RequirementLink[], openBar: number) {
  const model = modelOf(db, ws);
  const rows = cubePageRows(of(db.cube_entity, ws), of(db.cube_measure, ws), of(db.cube_key, ws), of(db.cube_mapping, ws), of(db.cube_mapping_input, ws), of(db.cube_attribute, ws));
  const feeds = cubeRequirementFeeds(mappingIndex({ entities: model.entities, attributes: model.attributes, cubeMappings: rows.cubeMappings as never, cubeMappingInputs: rows.cubeMappingInputs as never }), model.attributes);
  const rx = buildRequirementIndex(requirements, links, model, feeds);
  // the busiest logical entity: the most mappings and feeds on its attributes
  const busy = new Map<Uuid, number>();
  const entityOf = new Map(model.attributes.map((a) => [a.id, a.entity_id]));
  for (const m of model.mappings) busy.set(entityOf.get(m.attribute_id)!, (busy.get(entityOf.get(m.attribute_id)!) ?? 0) + 1);
  for (const f of Object.values(feeds ?? {})) for (const x of f) for (const input of x.inputs) {
    const e = entityOf.get(input);
    if (e) busy.set(e, (busy.get(e) ?? 0) + 1);
  }
  const empty = { entities: new Set<Uuid>(), tables: new Set<Uuid>(), requirements: new Set<Uuid>() };
  const lineage = lineageIndex(rx, model);
  const inputOf = (id: Uuid): ContextInput => ({ start: { kind: "entity", id }, lineage, requirements: rx, relationships: model.relationships, onCanvas: empty });
  // of the 200 busiest logical entities, the one whose worst plan is largest
  const logical = model.entities
    .filter(isLogical)
    .sort((a, b) => (busy.get(b.id) ?? 0) - (busy.get(a.id) ?? 0))
    .slice(0, 200)
    .map((e) => ({ e, n: contextGroups(inputOf(e.id), WORST)!.total }))
    .sort((a, b) => b.n - a.n)[0]!.e;
  const input = inputOf(logical.id);
  const worst = contextGroups(input, WORST)!;
  console.log(`${name}: ${model.entities.length} entities, ${model.attributes.length} attributes, ${model.mappings.length} mappings, ${rows.cubeMappings.length} dimensional mappings, ${requirements.length} requirements; the busiest entity ${logical.name}: ${contextGroups(input, contextDefaults("logical"))!.total} cards by default, ${worst.total} at the worst options`);

  const results = [
    time("the dialog opens (lineageIndex + the default plan)", openBar, () =>
      contextGroups({ ...input, lineage: lineageIndex(rx, model) }, contextDefaults("logical")),
    ),
    time("an option change (the worst options, the index kept)", 16, () => contextGroups(input, WORST)),
  ];
  // the placement: the worst plan's cards up to 200, around the object among 300 cards already there
  const anchor: Rect = { x: 3000, y: 1500, w: CARD_W, h: 300 };
  const occupied: Rect[] = Array.from({ length: 300 }, (_, i) => ({ x: (i % 20) * 320, y: Math.floor(i / 20) * 260, w: CARD_W, h: 200 })).filter((r) => !(r.x < anchor.x + anchor.w && r.x + r.w > anchor.x && r.y < anchor.y + anchor.h && r.y + r.h > anchor.y));
  let left = CONTEXT_MAX_CARDS;
  const cap = <T,>(list: readonly T[]) => {
    const taken = list.slice(0, Math.max(0, left));
    left -= taken.length;
    return taken;
  };
  const sources = cap(worst.sources), targets = cap(worst.targets), related = cap(worst.related), reqs = cap(worst.requirements);
  const placed = sources.length + targets.length + related.length + reqs.length;
  results.push(
    time(`the placement of ${placed} cards among ${occupied.length}`, 30, () =>
      contextLayout({
        anchor,
        sources: sources.map((c) => ({ key: `s:${c.id}`, h: 180, distance: c.distance! })),
        targets: targets.map((c) => ({ key: `t:${c.id}`, h: 180, distance: c.distance! })),
        related: related.map((c) => ({ key: `r:${c.id}`, h: 180 })),
        requirements: reqs.map((c) => ({ key: `q:${c.id}`, h: 100 })),
        occupied,
        frames: [],
      }),
    ),
  );
  // and the canvas's limit itself: 200 cards in five columns each side, related and requirement cards, among the 300
  const many = (n: number, k: string) => Array.from({ length: n }, (_, i) => ({ key: `${k}${i}`, h: 120 + (i % 5) * 40, distance: 1 + (i % 5) }));
  results.push(
    time("the placement of 200 cards among 300 (the limit, D-S11)", 30, () =>
      contextLayout({ anchor, sources: many(80, "s"), targets: many(80, "t"), related: many(20, "r"), requirements: many(20, "q"), occupied, frames: [] }),
    ),
  );
  return results.every(Boolean);
}

const synth = synthetic();
const { requirements, links } = syntheticRequirements(synth, SYNTHETIC_WS);
const a = report("Synthetic (D-75's model with 500 requirements and 3,000 links)", synth, SYNTHETIC_WS, requirements, links, 100);

const large = buildSeed() as ChecksDb;
addLargeWorkspace(large, new Date().toISOString());
const b = report("Performance test", large, LARGE_IDS.workspace, of(large.requirement, LARGE_IDS.workspace), of(large.requirement_link, LARGE_IDS.workspace), 30);

console.log(a && b ? "Every bar met." : "A bar was MISSED.");
