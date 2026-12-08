// npx tsx scripts/example-gaps.ts (slice 48, step 2a): every gap the app's own rules find in the help's example, built
// from its seed (`buildExampleDb`): the model checks of the project home with the whole workspace in scope (D-75, with
// InfoCube's), each project's model consistency (slice 7b: type conflicts, attributes without a source), the
// requirements' coverage (D-31 at both levels, D-70), mappings and dimensional mappings not approved, logical attributes
// not mapped and dimensional attributes not fed (through calculations, D-73), and source columns no mapping reads.
// Reads the builder's rows only; writes nothing.

import { buildExampleDb } from "../src/compose/example-seed";
import { EXAMPLE_IDS } from "../src/data/example/ids";
import { buildRequirementIndex } from "../src/domain/model/requirement-index";
import { requirementCoverage } from "../src/domain/model/requirements";
import { countsAsMapped, derivationIndex } from "../src/domain/model/derivations";
import { modelConsistency } from "../src/domain/source-changes/consistency";
import { workspaceModelOf, type StoredRows } from "../src/domain/model/workspace-model";
import { cubeModuleChecks } from "../src/compose/checks";
import { lineOf, modelChecks, type CheckInput } from "../src/domain/model/checks";
import { cubeRequirementFeeds, mappingIndex } from "../src/modules/infocube/domain/mappings";
import { cubePageRows } from "../src/modules/infocube/domain/view";
import { cubeIndex } from "../src/modules/infocube/domain/keys";
import { lookupModel } from "../src/domain/model/requirements";

const db = buildExampleDb();
const ws = EXAMPLE_IDS.workspace;
const model = workspaceModelOf(db as unknown as StoredRows, ws);
const rows = cubePageRows(db.cube_entity, db.cube_measure, db.cube_key, db.cube_mapping, db.cube_mapping_input, db.cube_attribute);
const feeds = cubeRequirementFeeds(mappingIndex({ entities: model.entities, attributes: model.attributes, cubeMappings: rows.cubeMappings as never, cubeMappingInputs: rows.cubeMappingInputs as never }), model.attributes);
const lookup = lookupModel(model, feeds);
const cube = cubeIndex({ entities: model.entities, attributes: model.attributes, relationships: model.relationships, cubeEntities: rows.cubeEntities as never, cubeMeasures: rows.cubeMeasures as never, cubeKeys: rows.cubeKeys as never });

const entityName = new Map(model.entities.map((e) => [e.id, e.name]));
const attr = new Map(model.attributes.map((a) => [a.id, a]));
const label = (id: string) => `${entityName.get(attr.get(id)?.entity_id ?? "") ?? "?"}.${attr.get(id)?.name ?? "?"}`;
const column = new Map(model.sourceColumns.map((c) => [c.id, c]));
const tableName = new Map(model.sourceTables.map((t) => [t.id, t.name]));
const columnLabel = (id: string) => `${tableName.get(column.get(id)?.source_table_id ?? "") ?? "?"}.${column.get(id)?.name ?? "?"}`;
const level = (attributeId: string) => model.entities.find((e) => e.id === attr.get(attributeId)?.entity_id)?.model_level;

console.log("== Model checks (the project home, the whole workspace in scope) ==");
const input: CheckInput = { model, lookup, scope: null };
const checks = modelChecks(input, cubeModuleChecks(true, rows, input, cube));
for (const g of checks.groups) {
  if (!g.items.length) continue;
  console.log(`- ${g.title} (${g.items.length})`);
  for (const item of g.items) {
    const line = lineOf(item);
    console.log(`    ${line.name}${line.detail ? ` — ${line.detail}` : ""}`);
  }
}
console.log(`  total lines: ${checks.count}`);

console.log("\n== Model consistency per project (slice 7b) ==");
const requirementIndex = buildRequirementIndex(db.requirement, db.requirement_link, model, feeds);
for (const p of db.project) {
  const canvasIds = db.project_canvas.filter((l) => l.project_id === p.id).sort((a, b) => a.sort_order - b.sort_order).map((l) => l.canvas_id);
  const items = db.canvas_item.filter((i) => canvasIds.includes(i.canvas_id));
  const c = modelConsistency(model, items, canvasIds, requirementIndex, [], []);
  const lines = c.groups.flatMap((g) => g.lines.map((l) => `${g.title}: ${l.name} (${l.meta})`));
  console.log(`- ${p.name}: ${lines.length ? "" : "nothing"}`);
  for (const l of lines) console.log(`    ${l}`);
}

console.log("\n== Requirements' coverage (D-31, D-70) ==");
for (const r of db.requirement) {
  const cov = requirementCoverage(r.id, db.requirement_link, model, feeds);
  const gaps = [
    ...cov.notApproved.map((id) => `${label(id)} mapped, not approved`),
    ...cov.notMapped.map((id) => `${label(id)} not mapped`),
    ...cov.entityGaps.map((id) => `${entityName.get(id)} no covered attribute`),
  ];
  console.log(`- ${r.key} ${r.name}: ${cov.covered.length} of ${cov.total} covered${cov.done ? " (done)" : ""}${gaps.length ? `; ${gaps.join("; ")}` : ""}`);
}

console.log("\n== Mappings not approved ==");
for (const m of model.mappings.filter((x) => x.status !== "approved")) {
  const inputs = model.mappingInputs.filter((i) => i.mapping_id === m.id).map((i) => columnLabel(i.source_column_id));
  console.log(`- ${inputs.join(" + ")} → ${label(m.attribute_id)}: ${m.status}`);
}
for (const m of db.cube_mapping.filter((x) => x.status !== "approved")) console.log(`- (dimensional) → ${label(m.attribute_id)}: ${m.status}`);

console.log("\n== Attributes not mapped (logical) or not fed (dimensional), through calculations (D-73) ==");
const derivations = derivationIndex(model.attributes, model.attributeInputs);
const mapped = new Set(model.mappings.map((m) => m.attribute_id));
const fed = new Set(db.cube_mapping.filter((m) => m.deleted_at === null).map((m) => m.attribute_id));
const counts = countsAsMapped(derivations, (id) => mapped.has(id) || fed.has(id));
for (const a of model.attributes) if (!counts(a.id)) console.log(`- ${label(a.id)} (${level(a.id)}${a.is_primary_key ? ", primary key" : ""}${a.is_calculated ? ", calculated" : ""})`);

console.log("\n== Source columns no mapping reads ==");
const read = new Set(model.mappingInputs.map((i) => i.source_column_id));
for (const c of model.sourceColumns) if (!read.has(c.id)) console.log(`- ${columnLabel(c.id)}`);
