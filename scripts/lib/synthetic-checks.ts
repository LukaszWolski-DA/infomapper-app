// The synthetic model of the checks' benches (slice 20, step 2): about 20,000 attributes, 2,000 entities, 2,000
// relationships, 3,000 copies (chains, wrong ways, missing relationships), duplicates, calculations, 3,000 approved
// source mappings and 1,500 dimensional mappings. Since slice 66 (D-T6) the columns' types fit their attributes but for
// 5 % of the mappings, a fifth of the mappings are transformations with a rule (one in 50 of them wrong, one in 50 of the
// direct ones keeps its rule), 2,000 of the copied keys are mapped from a column with a declared foreign key (one in 40 to
// a table that does not load the entity), one copied key in 20 may be empty and 95 % of the definitions are written. Plain data, no node module, so the browser bench bundles it too.

import type { ChecksDb } from "./checks-model";

export const SYNTHETIC_WS = "01900000-0000-7000-8000-ffff00000001";


/**
 * `naming` (slice 63, AC-9, D-S9): the preset «Data warehouse» and the built-in BK classification on every fifth column;
 * the attributes 2 and 5 of every entity named in PascalCase (`Attr2`, `Attr5`), so about a quarter of the names break a
 * rule (with every logical entity's single primary key `attr_0`, which lacks `_id`).
 */
export function synthetic(options: { naming?: boolean } = {}): ChecksDb {
  const db = { workspace: [], concept: [], entity: [], attribute: [], attribute_input: [], relationship: [], source_system: [], source_table: [], source_column: [], mapping: [], mapping_input: [] } as unknown as ChecksDb;
  const ws = "01900000-0000-7000-8000-ffff00000001";
  let n = 0;
  const id = () => `01900000-0000-7000-8000-${(++n).toString(16).padStart(12, "0")}`;
  const std = () => ({ id: id(), workspace_id: ws, version: 1, created_at: "2026-11-08T00:00:00.000Z", created_by: ws, updated_at: "2026-11-08T00:00:00.000Z", updated_by: ws, deleted_at: null });
  db.workspace.push({ ...std(), id: ws, infocube: true } as never);
  const concept = { ...std(), name: "C", description_html: null, description_text: null, color: "#000", sort_order: 0 };
  db.concept.push(concept as never);
  const TYPES = ["string", "integer", "decimal", "date"] as const;
  const ENTITIES = 2_000, LOGICAL = 1_500;
  const entities: string[] = [];
  const attrs: { id: string; entity: string; pk: boolean; type: string }[][] = [];
  for (let e = 0; e < ENTITIES; e++) {
    const row = { ...std(), concept_id: concept.id, name: `Entity ${e}`, alias: null, model_level: e < LOGICAL ? "logical" : "dimensional", stereotype: "object", definition_html: null, definition_text: null };
    db.entity.push(row as never);
    entities.push(row.id);
    const list = [];
    for (let k = 0; k < 10; k++) {
      const type = k === 0 ? "integer" : TYPES[(e + k) % 4]!;
      const name = k === 9 && e % 50 === 0 ? " Attr_1 " : options.naming && (k === 2 || k === 5) ? `Attr${k}` : `attr_${k}`; // a duplicate in every 50th entity
      const a = { ...std(), entity_id: row.id, name, alias: null, sort_order: k, data_type: type, custom_type: null, type_length: null, type_precision: null, type_scale: null, is_primary_key: k === 0, is_foreign_key: false, is_business_key: false, is_pii: false, is_nullable: k !== 0, definition_html: null, definition_text: null, copied_from_attribute_id: null as string | null, is_calculated: false, calc_rule: null as string | null };
      db.attribute.push(a as never);
      list.push({ id: a.id, entity: row.id, pk: k === 0, type });
    }
    attrs.push(list);
  }
  // an index and a count per entity: 3,000 copies, each scanning 20,000 attributes, took 40 s in CI
  const byId = new Map(db.attribute.map((a) => [a.id, a]));
  const attribute = (id: string) => byId.get(id)!;
  const held = new Map(entities.map((id) => [id, 10]));
  const copy = (entity: number, of: string, name: string) => {
    const o = attribute(of);
    const a = { ...o, ...std(), entity_id: entities[entity]!, name, sort_order: 10 + held.get(entities[entity]!)!, is_primary_key: false, is_foreign_key: true, copied_from_attribute_id: of };
    db.attribute.push(a);
    byId.set(a.id, a);
    held.set(a.entity_id, held.get(a.entity_id)! + 1);
    return a.id;
  };
  // 2,000 logical relationships, 1:N; most many sides hold a copy of the key, some a copy of a copy, some none
  const copies: string[] = [];
  for (let r = 0; r < 2_000; r++) {
    const one = r % LOGICAL, many = (r * 7 + 3) % LOGICAL;
    if (one === many) continue;
    db.relationship.push({ ...std(), from_entity_id: entities[one]!, to_entity_id: entities[many]!, label: "has", from_min: 1, from_max: "1", to_min: 0, to_max: "n", description: null, from_role: null, to_role: null } as never);
    if (r % 10 !== 0) copies.push(copy(many, attrs[one]![0]!.id, `key_${one}`));
  }
  // chains, wrong ways and copies without a relationship, up to 3,000 copies
  for (let i = 0; copies.length < 2_500; i++) copies.push(copy((i * 13 + 5) % LOGICAL, copies[i]!, `chain_${i}`));
  for (let i = 0; copies.length < 2_800; i++) copies.push(copy(i % LOGICAL, attrs[(i * 7 + 3) % LOGICAL]![0]!.id, `wrong_${i}`));
  for (let i = 0; copies.length < 3_000; i++) copies.push(copy((i * 31 + 11) % LOGICAL, attrs[(i * 17 + 1) % LOGICAL]![0]!.id, `loose_${i}`));
  // the column's type that fits an attribute's; every 20th mapping's does not
  const FITS: Record<string, string> = { string: "varchar", integer: "int", decimal: "decimal", date: "date" };
  let maps = 0;
  const feed = (attributeId: string, columnId: string) => {
    const n = maps++;
    const transform = n % 5 === 0;
    const rule = transform ? (n % 250 === 0 ? "CASE WHEN x = -1 THEN 1 WHEN 0 THEN 0 END" : "CASE WHEN status = 'open' THEN 1 ELSE CAST(flag AS int) END") : n % 50 === 1 ? "UPPER(TRIM(x))" : null;
    const m = { ...std(), attribute_id: attributeId, kind: transform ? "transform" : "direct", rule_expression: rule, status: "approved", note_html: null, note_text: null, approved_by: ws, approved_at: "2026-11-01T00:00:00.000Z", review_reason: null };
    db.mapping.push(m as never);
    db.mapping_input.push({ ...std(), mapping_id: m.id, source_column_id: columnId, sort_order: 0 } as never);
  };
  const columnOf = (table: string, name: string, ordinal: number, data_type: string, over: object) => ({ ...std(), source_table_id: table, name, ordinal, data_type, type_length: data_type === "varchar" ? 50 : null, type_precision: null, type_scale: null, is_nullable: true, is_primary_key: false, is_foreign_key: false, comment: null, missing_since: null, retired_since: null, ...over });
  // 300 tables of 10 columns, 3,000 approved source mappings onto logical attributes
  const system = { ...std(), name: "S", description: null };
  db.source_system.push(system as never);
  for (let t = 0; t < 300; t++) {
    const table = { ...std(), source_system_id: system.id, database_name: "d", schema_name: "s", name: `t${t}` };
    db.source_table.push(table as never);
    for (let c = 0; c < 10; c++) {
      const target = attrs[(t * 10 + c) % LOGICAL]![(c % 9) + 1]!;
      const column = columnOf(table.id, `c${c}`, c, maps % 20 === 7 ? "bit" : FITS[target.type]!, { missing_since: t % 40 === 0 ? "2026-11-01T00:00:00.000Z" : null });
      db.source_column.push(column as never);
      feed(target.id, column.id);
    }
  }
  // slice 66: 2,000 declared foreign keys, each column loading a copied key; an entity e is loaded by the tables t with
  // t * 10 + c = e (mod LOGICAL), so its own table is e / 10
  db.source_relationship = [];
  db.source_relationship_column = [];
  const tableIds = db.source_table.map((t) => t.id), keyColumns = db.source_column.filter((c) => c.ordinal === 0).map((c) => c.id);
  const entityAt = new Map(entities.map((id, i) => [id, i]));
  const originals = new Map(db.attribute.map((a) => [a.id, a]));
  copies.slice(0, 2_000).forEach((copyId, i) => {
    let key = originals.get(copyId)!;
    while (key.copied_from_attribute_id) key = originals.get(key.copied_from_attribute_id)!;
    const loads = Math.floor(entityAt.get(key.entity_id)! / 10), from = (loads + 7) % 300;
    const column = columnOf(tableIds[from]!, `fk${i}`, 10 + i, "int", { is_foreign_key: true });
    db.source_column.push(column as never);
    feed(copyId, column.id);
    const to = i % 40 === 0 ? (loads + 11) % 300 : loads;
    const fk = { ...std(), source_table_id: tableIds[from]!, to_source_table_id: tableIds[to]!, name: `fk_${i}`, kind: "declared", missing_since: null };
    db.source_relationship!.push(fk as never);
    db.source_relationship_column!.push({ ...std(), source_relationship_id: fk.id, from_column_id: column.id, to_column_id: keyColumns[to]!, sort_order: 0 } as never);
  });
  for (let e = 0; e < LOGICAL; e += 20) {
    const a = attribute(attrs[e]![8]!.id);
    a.is_calculated = true;
    db.attribute_input.push({ ...std(), attribute_id: a.id, input_attribute_id: attrs[e]![7]!.id, sort_order: 0 } as never);
  }
  // InfoCube: every 5th dimensional entity a fact, the rest dimensions; 1,500 approved dimensional mappings
  db.cube_entity = [];
  db.cube_measure = [];
  db.cube_key = [];
  db.cube_mapping = [];
  db.cube_mapping_input = [];
  for (let e = LOGICAL; e < ENTITIES; e++) {
    const fact = e % 5 === 0;
    db.cube_entity.push({ ...std(), entity_id: entities[e]!, role: fact ? "fact" : "dimension", grain: fact && e % 2 ? "One row" : null, fact_type: fact ? "transaction" : null, is_factless: fact ? false : null, base_fact_entity_id: null, dim_kind: fact ? null : "standard", history: fact ? null : "overwrite", snapshot_period: null, has_unknown_member: fact ? null : true } as never);
  }
  // slice 22: every dimension related to a fact (400 relationships); every 4th dimension's unknown member off (100
  // `nounk` lines); a stored value "abc" on three attributes of every dimension (1,200 rows; those of the 300 dimensions
  // with it on that are no String do not fit: `unkval` lines)
  db.cube_attribute = [];
  for (let e = LOGICAL, d = 0; e < ENTITIES; e++) {
    if (e % 5 === 0) continue;
    const fact = LOGICAL + ((e - LOGICAL) % 100) * 5;
    db.relationship.push({ ...std(), from_entity_id: entities[e]!, to_entity_id: entities[fact]!, label: "describes", from_min: 1, from_max: "1", to_min: 0, to_max: "n", description: null, from_role: null, to_role: null } as never);
    if (d++ % 4 === 0) (db.cube_entity.find((c) => c.entity_id === entities[e]) as { has_unknown_member: boolean }).has_unknown_member = false;
    for (const k of [1, 4, 7]) db.cube_attribute.push({ ...std(), attribute_id: attrs[e]![k]!.id, unknown_value: "abc" } as never);
  }
  for (let i = 0; i < 1_500; i++) {
    const target = attrs[LOGICAL + (i % (ENTITIES - LOGICAL))]![(i % 9) + 1]!;
    const input = attrs[(i * 3) % LOGICAL]![(i % 9) + 1]!;
    const m = { ...std(), attribute_id: target.id, kind: "direct", rule_expression: null, status: "approved", note: null, approved_by: ws, approved_at: "2026-11-01T00:00:00.000Z", lookup_relationship_id: null, lookup_default: null };
    db.cube_mapping.push(m as never);
    db.cube_mapping_input.push({ ...std(), mapping_id: m.id, attribute_id: input.id, sort_order: 0 } as never);
  }
  // slice 66: every 20th copied key may be empty, against its relationship's minimum of 1
  copies.forEach((id, i) => i % 20 === 0 && (originals.get(id)!.is_nullable = true));
  // slice 66: definitions on 95 % of the entities and attributes
  db.entity.forEach((e, i) => (e.definition_text = i % 20 ? "What it is, in one sentence." : null));
  db.attribute.forEach((a, i) => (a.definition_text = i % 20 ? "What it says, in one sentence." : null));
  if (options.naming) {
    const bk = { ...std(), code: "BK", name: "Business key", name_key: "business key", scope: "column", origin: "builtin", definition: null };
    db.classification = [bk as never];
    db.classification_link = db.source_column
      .filter((_, i) => i % 5 === 0)
      .map((c) => ({ ...std(), classification_id: bk.id, source_table_id: null, source_column_id: c.id }) as never);
    db.naming_rule = [
      ["concept", "title", null, null],
      ["entity", "title", null, null],
      ["attribute", "snake", "_id", "_number, _code"],
      ["relationship", "lower", null, null],
      ["fact", "title", null, null],
      ["dimension", "title", null, null],
    ].map(([kind, style, pk, bks]) => ({ ...std(), kind, style, max_length: null, pk_suffix: pk, bk_suffixes: bks }) as never);
  }
  return db;
}

