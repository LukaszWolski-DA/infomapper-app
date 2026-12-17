// The writer of `model/v1` (slice 61, D-T1, D-T4, D-T7 to D-T10): one snapshot (the live model, or a baseline's content
// read back with `snapshotOfContent`) to the file's object, then to YAML or JSON. The object's keys are put in the
// description's order and its empty optional fields dropped by `canonical`, so the bytes depend on the model only: two
// writes of one state are equal, and a change touches its own lines. Pure.

import { Document, parse, Scalar, visit } from "yaml";
import { z } from "zod";
import type { Uuid } from "../ids";
import { isLogical } from "../model/levels";
import { buildRequirementIndex } from "../model/requirement-index";
import { usesExpression, usesSeverity, type AttributeFeeds } from "../model/requirements";
import { checkMappingTypes } from "../model/type-check";
import type { WorkspaceSnapshot } from "../model/workspace-model";
import type { Attribute, Entity, ModuleTable, Relationship, SourceColumn, SourceTable } from "../types";
import type { ExportRefs, ModelExportContribution } from "./contribution";
import { FORMAT, FORMAT_REVISION } from "./model-v1";
import { compareNatural, compareText, sortBy } from "./order";
import { richMarkdown } from "./rich-markdown";
import { CORE_VALUES } from "./values";

/** What the file describes (its head's `state`); `changed_at` comes from the change log (live) or the baseline. */
export type ExportState = { readonly kind: "live"; readonly changedAt: string } | { readonly kind: "baseline"; readonly changedAt: string; readonly id: Uuid; readonly name: string; readonly note: string | null };

export interface ModelFileInput<T extends ModuleTable> {
  readonly snapshot: WorkspaceSnapshot<T>;
  readonly state: ExportState;
  readonly contributions: readonly ModelExportContribution<T>[];
}

const live = <R extends { deleted_at: string | null }>(rows: readonly R[]) => rows.filter((r) => r.deleted_at === null);
const SOMEONE = "Someone";

/** A cardinality as one token: `0..1`, `1`, `0..n`, `1..n`. */
const cardinality = (min: 0 | 1, max: "1" | "n") => (max === "1" ? (min === 1 ? "1" : "0..1") : `${min}..n`);

/** Plain text, or rich text as Markdown when there is HTML; a row with text and no HTML keeps its lines. */
function markdownOf(html: string | null, plain: string | null): string | undefined {
  if (html) return richMarkdown(html) ?? undefined;
  if (!plain?.trim()) return undefined;
  const escaped = plain.trim().replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return richMarkdown(escaped.split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, "<br>")}</p>`).join("")) ?? undefined;
}

const textOf = (s: string | null | undefined) => (s?.trim() ? s : undefined);

/** The file's object for one state, before `canonical`: keys in any order, empty optional fields allowed. */
export function modelFile<T extends ModuleTable>({ snapshot, state, contributions }: ModelFileInput<T>): Record<string, unknown> {
  const { model, workspace } = snapshot;
  const on = contributions.filter((c) => c.on(snapshot));

  // ---- lookups ----
  const entities = live(model.entities);
  const entityById = new Map(entities.map((e) => [e.id, e]));
  const concepts = live(model.concepts);
  const conceptName = new Map(concepts.map((c) => [c.id, c.name]));
  const attributes = live(model.attributes).filter((a) => entityById.has(a.entity_id));
  const attributeById = new Map(attributes.map((a) => [a.id, a]));
  const attributesOf = new Map<Uuid, Attribute[]>();
  for (const a of attributes) (attributesOf.get(a.entity_id) ?? attributesOf.set(a.entity_id, []).get(a.entity_id)!).push(a);
  for (const list of attributesOf.values()) list.sort((a, b) => a.sort_order - b.sort_order || compareText(a.name, b.name) || compareText(a.id, b.id));
  const allAttributes = new Map(model.attributes.map((a) => [a.id, a]));
  const allEntities = new Map(model.entities.map((e) => [e.id, e]));
  const lost = new Map(model.lostOriginals.map((o) => [o.id, o]));
  const relationshipsAll = new Map(model.relationships.map((r) => [r.id, r]));
  const people = new Map(snapshot.people.map((p) => [p.id, p.display_name]));

  const systems = live(model.sourceSystems);
  const systemName = new Map(systems.map((s) => [s.id, s.name]));
  const tables = live(model.sourceTables).filter((t) => systemName.has(t.source_system_id));
  const tableById = new Map(tables.map((t) => [t.id, t]));
  const columns = live(model.sourceColumns).filter((c) => tableById.has(c.source_table_id));
  const columnById = new Map(columns.map((c) => [c.id, c]));

  const entityName = (id: Uuid) => entityById.get(id)?.name ?? allEntities.get(id)?.name ?? "?";
  const attributePath = (id: Uuid) => {
    const a = attributeById.get(id) ?? allAttributes.get(id);
    if (!a) return lost.has(id) ? `${lost.get(id)!.entityName}.${lost.get(id)!.name}` : "?";
    return `${entityName(a.entity_id)}.${a.name}`;
  };
  const tablePath = (t: SourceTable) => `${systemName.get(t.source_system_id) ?? "?"}:${[t.database_name, t.schema_name, t.name].filter((p) => p).join(".")}`;
  const columnPath = (c: SourceColumn) => `${tablePath(tableById.get(c.source_table_id)!)}.${c.name}`;
  const relationshipPath = (id: Uuid) => {
    const r = relationshipsAll.get(id);
    return r ? `${entityName(r.from_entity_id)} → ${entityName(r.to_entity_id)}` : "?";
  };
  const personName = (id: Uuid | null) => (id ? (people.get(id) ?? SOMEONE) : undefined);

  // ---- classifications (D-T7): the code, or the name of one without ----
  const classifications = live(model.classifications);
  const classificationItem = new Map(classifications.map((c) => [c.id, c.code ?? c.name]));
  const classesOf = new Map<Uuid, string[]>();
  for (const l of live(model.classificationLinks)) {
    const item = classificationItem.get(l.classification_id);
    const target = l.source_column_id ?? l.source_table_id;
    if (!item || !target) continue;
    (classesOf.get(target) ?? classesOf.set(target, []).get(target)!).push(item);
  }
  const classes = (id: Uuid) => [...new Set(classesOf.get(id) ?? [])].sort(compareText);

  // ---- the logical model ----
  const attributeInputs = new Map<Uuid, Uuid[]>();
  for (const i of [...live(model.attributeInputs)].sort((a, b) => a.sort_order - b.sort_order)) {
    if (!attributeById.has(i.input_attribute_id)) continue;
    (attributeInputs.get(i.attribute_id) ?? attributeInputs.set(i.attribute_id, []).get(i.attribute_id)!).push(i.input_attribute_id);
  }

  const attribute = (a: Attribute): Record<string, unknown> => {
    const original = a.copied_from_attribute_id;
    const originalLive = original ? attributeById.has(original) : false;
    return {
      name: a.name,
      id: a.id,
      alias: textOf(a.alias),
      type: a.data_type,
      custom_type: a.data_type === "custom" ? textOf(a.custom_type) : undefined,
      length: a.type_length ?? undefined,
      precision: a.type_precision ?? undefined,
      scale: a.type_scale ?? undefined,
      primary_key: a.is_primary_key || undefined,
      foreign_key: a.is_foreign_key || undefined,
      business_key: a.is_business_key || undefined,
      personal_data: a.is_pii || undefined,
      nullable: a.is_nullable ? undefined : false,
      definition: markdownOf(a.definition_html, a.definition_text),
      copy_of: original ? attributePath(original) : undefined,
      copy_of_id: original ?? undefined,
      copy_of_deleted: original && !originalLive ? true : undefined,
      calculated: a.is_calculated
        ? {
            rule: textOf(a.calc_rule),
            inputs: (attributeInputs.get(a.id) ?? []).map((id) => ({ attribute: attributeById.get(id)!.name, attribute_id: id })),
          }
        : undefined,
    };
  };

  const entityHead = (e: Entity): Record<string, unknown> => ({
    name: e.name,
    id: e.id,
    alias: textOf(e.alias),
    concept: conceptName.get(e.concept_id) ?? "?",
    concept_id: e.concept_id,
    definition: markdownOf(e.definition_html, e.definition_text),
  });

  const relationship = (r: Relationship): Record<string, unknown> => ({
    id: r.id,
    from: entityName(r.from_entity_id),
    from_id: r.from_entity_id,
    to: entityName(r.to_entity_id),
    to_id: r.to_entity_id,
    label: textOf(r.label),
    from_cardinality: cardinality(r.from_min, r.from_max),
    to_cardinality: cardinality(r.to_min, r.to_max),
    from_role: textOf(r.from_role),
    to_role: textOf(r.to_role),
    description: textOf(r.description),
  });

  const refs: ExportRefs = {
    entityName,
    attributePath,
    relationshipPath,
    personName,
    markdown: markdownOf,
    entityHead,
    attribute,
    relationship,
    attributesOf: (id) => attributesOf.get(id) ?? [],
  };

  const logical = entities.filter(isLogical);
  const logicalIds = new Set(logical.map((e) => e.id));
  const relationshipRows = sortBy(
    live(model.relationships).filter((r) => logicalIds.has(r.from_entity_id) && logicalIds.has(r.to_entity_id)),
    (r) => entityName(r.from_entity_id),
    (r) => entityName(r.to_entity_id),
    (r) => r.label ?? "",
  );

  // ---- sources ----
  const status = (row: { missing_since: string | null; retired_since?: string | null }) => (row.retired_since ? "retired" : row.missing_since ? "missing" : undefined);
  const columnsOf = new Map<Uuid, SourceColumn[]>();
  for (const c of columns) (columnsOf.get(c.source_table_id) ?? columnsOf.set(c.source_table_id, []).get(c.source_table_id)!).push(c);
  const sourceColumn = (c: SourceColumn) => ({
    name: c.name,
    id: c.id,
    ordinal: c.ordinal,
    type: c.data_type,
    length: c.type_length === null ? undefined : c.type_length === -1 ? "max" : c.type_length,
    precision: c.type_precision ?? undefined,
    scale: c.type_scale ?? undefined,
    nullable: c.is_nullable ? undefined : false,
    primary_key: c.is_primary_key || undefined,
    foreign_key: c.is_foreign_key || undefined,
    default: textOf(c.default_value),
    comment: textOf(c.comment),
    note: markdownOf(c.note_html, c.note_text),
    status: status(c),
    missing_since: c.missing_since ?? undefined,
    retired_since: c.retired_since ?? undefined,
    not_needed: c.not_needed || undefined,
    classifications: classes(c.id),
  });
  const sourceTable = (t: SourceTable) => ({
    name: t.name,
    id: t.id,
    database: textOf(t.database_name),
    schema: textOf(t.schema_name),
    object_type: t.object_type,
    file_format: textOf(t.file_format),
    row_count: t.row_count ?? undefined,
    comment: textOf(t.comment),
    note: markdownOf(t.note_html, t.note_text),
    status: status(t),
    missing_since: t.missing_since ?? undefined,
    retired_since: t.retired_since ?? undefined,
    classifications: classes(t.id),
    columns: [...(columnsOf.get(t.id) ?? [])].sort((a, b) => a.ordinal - b.ordinal || compareText(a.name, b.name) || compareText(a.id, b.id)).map(sourceColumn),
  });
  const pairs = new Map<Uuid, { from: Uuid; to: Uuid; order: number }[]>();
  for (const p of live(model.sourceRelationshipColumns)) {
    if (!columnById.has(p.from_column_id) || !columnById.has(p.to_column_id)) continue;
    (pairs.get(p.source_relationship_id) ?? pairs.set(p.source_relationship_id, []).get(p.source_relationship_id)!).push({ from: p.from_column_id, to: p.to_column_id, order: p.sort_order });
  }
  const sourceRelationships = sortBy(
    live(model.sourceRelationships).filter((r) => tableById.has(r.source_table_id) && tableById.has(r.to_source_table_id)),
    (r) => tablePath(tableById.get(r.source_table_id)!),
    (r) => r.name,
  ).map((r) => ({
    name: r.name,
    id: r.id,
    from: tablePath(tableById.get(r.source_table_id)!),
    from_id: r.source_table_id,
    to: tablePath(tableById.get(r.to_source_table_id)!),
    to_id: r.to_source_table_id,
    kind: r.kind,
    status: r.missing_since ? "missing" : undefined,
    columns: [...(pairs.get(r.id) ?? [])]
      .sort((a, b) => a.order - b.order)
      .map((p) => ({ from: columnById.get(p.from)!.name, from_id: p.from, to: columnById.get(p.to)!.name, to_id: p.to })),
  }));

  // ---- mappings ----
  const mappings = live(model.mappings).filter((m) => attributeById.has(m.attribute_id));
  const mappingInputs = new Map<Uuid, SourceColumn[]>();
  for (const i of [...live(model.mappingInputs)].sort((a, b) => a.sort_order - b.sort_order)) {
    const c = columnById.get(i.source_column_id);
    if (c) (mappingInputs.get(i.mapping_id) ?? mappingInputs.set(i.mapping_id, []).get(i.mapping_id)!).push(c);
  }
  const mappingRows = sortBy(mappings, (m) => attributePath(m.attribute_id)).map((m) => {
    const inputs = mappingInputs.get(m.id) ?? [];
    const check = checkMappingTypes(m, attributeById.get(m.attribute_id)!, inputs);
    return {
      id: m.id,
      target: attributePath(m.attribute_id),
      target_id: m.attribute_id,
      kind: m.kind,
      status: m.status,
      rule: textOf(m.rule_expression),
      inputs: inputs.map((c) => ({ column: columnPath(c), column_id: c.id })),
      note: markdownOf(m.note_html, m.note_text),
      review_reason: textOf(m.review_reason),
      approved_by: m.status === "approved" ? personName(m.approved_by) : undefined,
      approved_at: m.status === "approved" ? (m.approved_at ?? undefined) : undefined,
      type_check: {
        ok: check.ok,
        problems: check.problems.map((p) => ({ column: columnPath(columnById.get(p.source_column_id)!), column_id: p.source_column_id, message: p.message })),
      },
    };
  });

  // ---- requirements (coverage with the modules' feeds, D-70) ----
  const feeds: AttributeFeeds = Object.assign({}, ...on.map((c) => c.feeds?.(snapshot) ?? {}));
  const requirements = live(snapshot.requirements);
  const requirementById = new Map(requirements.map((r) => [r.id, r]));
  const index = buildRequirementIndex(requirements, snapshot.requirementLinks, model, feeds);
  const mappingTarget = new Map(mappings.map((m) => [m.id, m.attribute_id]));
  const attributeKey = (id: Uuid) => {
    const a = attributeById.get(id)!;
    return [entityName(a.entity_id), a.sort_order] as const;
  };
  const byAttribute = (a: Uuid, b: Uuid) => {
    const [x, y] = [attributeKey(a), attributeKey(b)];
    return compareText(x[0], y[0]) || x[1] - y[1] || compareText(a, b);
  };
  const requirementRows = [...requirements]
    .sort((a, b) => compareNatural(a.key, b.key) || compareText(a.id, b.id))
    .map((r) => {
      // links by kind (entity, attribute, mapping, table, column), then path, then id
      const links = index
        .linksOf(r.id)
        .map((k) => {
          if (k.entity_id && entityById.has(k.entity_id)) return { kind: 0, path: entityName(k.entity_id), id: k.entity_id, row: { entity: entityName(k.entity_id), entity_id: k.entity_id } };
          if (k.attribute_id && attributeById.has(k.attribute_id)) return { kind: 1, path: attributePath(k.attribute_id), id: k.attribute_id, row: { attribute: attributePath(k.attribute_id), attribute_id: k.attribute_id } };
          if (k.mapping_id && mappingTarget.has(k.mapping_id)) {
            const p = attributePath(mappingTarget.get(k.mapping_id)!);
            return { kind: 2, path: p, id: k.mapping_id, row: { mapping: p, mapping_id: k.mapping_id } };
          }
          if (k.source_table_id && tableById.has(k.source_table_id)) {
            const p = tablePath(tableById.get(k.source_table_id)!);
            return { kind: 3, path: p, id: k.source_table_id, row: { table: p, table_id: k.source_table_id } };
          }
          if (k.source_column_id && columnById.has(k.source_column_id)) {
            const p = columnPath(columnById.get(k.source_column_id)!);
            return { kind: 4, path: p, id: k.source_column_id, row: { column: p, column_id: k.source_column_id } };
          }
          return null;
        })
        .filter((x) => x !== null)
        .sort((a, b) => a.kind - b.kind || compareText(a.path, b.path) || compareText(a.id, b.id));
      const cov = index.coverage(r.id);
      const covered = new Set(cov.covered);
      const entityItems = [...cov.covered.filter((id) => entityById.has(id) && !attributeById.has(id)), ...cov.entityGaps]
        .filter((id) => entityById.has(id))
        .sort((a, b) => compareText(entityName(a), entityName(b)) || compareText(a, b))
        .map((id) => ({
          entity: entityName(id),
          entity_id: id,
          state: covered.has(id) ? "covered" : cov.entityNotApproved.includes(id) ? "not_approved" : "not_mapped",
          reason: covered.has(id) ? undefined : "entity_no_covered_attribute",
        }));
      const attributeItems = [...cov.covered.filter((id) => attributeById.has(id)), ...cov.notApproved, ...cov.notMapped]
        .filter((id) => attributeById.has(id))
        .sort(byAttribute)
        .map((id) => {
          const own = index.attributeCoverage(id);
          const state = own === "not_mapped" && index.isDimensional(id) ? "not_fed" : own;
          return { attribute: attributePath(id), attribute_id: id, state, reason: state === "not_approved" ? (index.gapReason(id) ?? undefined) : undefined };
        });
      const parent = r.parent_id ? requirementById.get(r.parent_id) : undefined;
      return {
        key: r.key,
        id: r.id,
        name: r.name,
        kind: r.kind,
        status: r.status,
        priority: r.priority,
        owner: textOf(r.owner_name),
        external_ref: textOf(r.external_ref),
        part_of: parent?.key,
        part_of_id: parent?.id,
        expression: usesExpression(r.kind) ? textOf(r.expression) : undefined,
        severity: usesSeverity(r.kind) ? (r.severity ?? undefined) : undefined,
        description: markdownOf(r.description_html, r.description_text),
        links: links.map((l) => l.row),
        coverage: { covered: cov.covered.length, total: cov.total, done: cov.done, items: [...entityItems, ...attributeItems] },
      };
    });

  // ---- projects (D-S2 (b)): their canvases' names and what lies on them, never where ----
  const canvasName = new Map(live(snapshot.canvases).map((c) => [c.id, c.name]));
  const itemsOn = new Map<Uuid, { entities: Set<Uuid>; tables: Set<Uuid>; requirements: Set<Uuid> }>();
  for (const i of live(snapshot.canvasItems)) {
    const on = itemsOn.get(i.canvas_id) ?? itemsOn.set(i.canvas_id, { entities: new Set(), tables: new Set(), requirements: new Set() }).get(i.canvas_id)!;
    if (i.entity_id && entityById.has(i.entity_id)) on.entities.add(i.entity_id);
    if (i.source_table_id && tableById.has(i.source_table_id)) on.tables.add(i.source_table_id);
    if (i.requirement_id && requirementById.has(i.requirement_id)) on.requirements.add(i.requirement_id);
  }
  const projectRows = sortBy(live(snapshot.projects), (p) => p.name).map((p) => {
    const canvasIds = [...new Set(snapshot.projectCanvases.filter((l) => l.project_id === p.id && canvasName.has(l.canvas_id)).map((l) => l.canvas_id))];
    const union = (pick: "entities" | "tables" | "requirements") => [...new Set(canvasIds.flatMap((c) => [...(itemsOn.get(c)?.[pick] ?? [])]))];
    return {
      name: p.name,
      id: p.id,
      description: textOf(p.description),
      canvases: canvasIds.map((id) => ({ name: canvasName.get(id)!, id })).sort((a, b) => compareText(a.name, b.name) || compareText(a.id, b.id)),
      entities: union("entities")
        .map((id) => ({ entity: entityName(id), entity_id: id }))
        .sort((a, b) => compareText(a.entity, b.entity) || compareText(a.entity_id, b.entity_id)),
      tables: union("tables")
        .map((id) => ({ table: tablePath(tableById.get(id)!), table_id: id }))
        .sort((a, b) => compareText(a.table, b.table) || compareText(a.table_id, b.table_id)),
      requirements: union("requirements")
        .map((id) => ({ requirement: requirementById.get(id)!.key, requirement_id: id }))
        .sort((a, b) => compareNatural(a.requirement, b.requirement) || compareText(a.requirement_id, b.requirement_id)),
    };
  });

  // ---- the file ----
  const values: Record<string, unknown> = { ...CORE_VALUES };
  for (const c of on) Object.assign(values, c.values);
  const modules = [workspace.infocube ? "infocube" : null, workspace.infodoc ? "infodoc" : null].filter((m) => m !== null);

  const file: Record<string, unknown> = {
    infomapper: FORMAT,
    format_revision: FORMAT_REVISION,
    state:
      state.kind === "live"
        ? { kind: "live", changed_at: state.changedAt }
        : { kind: "baseline", changed_at: state.changedAt, name: state.name, id: state.id, note: textOf(state.note) },
    workspace: {
      name: workspace.name,
      id: workspace.id,
      client: textOf(workspace.client_name),
      description: textOf(workspace.description),
      settings: { documentation_language: workspace.doc_language, data_vault_mode: workspace.dv2_mode, four_eyes: workspace.four_eyes, modules },
    },
    dictionaries: {
      naming_conventions: textOf(workspace.naming_conventions),
      stereotypes: [...live(model.stereotypes)]
        .sort((a, b) => compareText(a.name, b.name) || compareText(a.code, b.code))
        .map((s) => ({ code: s.code, name: s.name, definition: textOf(s.definition), origin: s.origin })),
      classifications: sortBy(classifications, (c) => c.scope, (c) => c.name).map((c) => ({
        name: c.name,
        id: c.id,
        code: c.code ?? undefined,
        scope: c.scope,
        origin: c.origin,
        definition: textOf(c.definition),
      })),
      values,
    },
    concepts: sortBy(concepts, (c) => c.name).map((c) => ({ name: c.name, id: c.id, definition: markdownOf(c.description_html, c.description_text) })),
    entities: sortBy(logical, (e) => e.name).map((e) => ({
      ...entityHead(e),
      stereotype: e.stereotype,
      attributes: (attributesOf.get(e.id) ?? []).map(attribute),
    })),
    relationships: relationshipRows.map(relationship),
    sources: {
      systems: sortBy(systems, (s) => s.name).map((s) => ({
        name: s.name,
        id: s.id,
        description: textOf(s.description),
        tables: sortBy(
          tables.filter((t) => t.source_system_id === s.id),
          tablePath,
        ).map(sourceTable),
      })),
      relationships: sourceRelationships,
    },
    mappings: mappingRows,
    requirements: requirementRows,
    projects: projectRows,
  };
  for (const c of on) file[c.key] = c.build(snapshot, refs);
  return file;
}

// ---- canonical form ----

type Def = { type: string; shape?: Record<string, z.ZodType>; innerType?: z.ZodType; element?: z.ZodType; valueType?: z.ZodType };
const defOf = (s: z.ZodType) => (s as unknown as { _zod: { def: Def } })._zod.def;

/** Whether a value is "nothing" for an optional field: absent, null, empty text or an empty list. */
const empty = (v: unknown) => v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0);

/**
 * The value in the description's form: every object's keys in the description's order, its empty optional fields
 * dropped, a key the description does not know refused (the writer and the description never drift apart).
 */
export function canonical(schema: z.ZodType, value: unknown, at = "$"): unknown {
  let def = defOf(schema);
  while (def.type === "optional" || def.type === "nullable" || def.type === "default") def = defOf(def.innerType!);
  if (def.type === "object" && value && typeof value === "object" && !Array.isArray(value)) {
    const shape = def.shape!;
    const v = value as Record<string, unknown>;
    for (const key of Object.keys(v)) if (!(key in shape) && v[key] !== undefined) throw new Error(`${at}.${key}: not in the description`);
    const out: Record<string, unknown> = {};
    for (const [key, field] of Object.entries(shape)) {
      const optional = defOf(field).type === "optional";
      if (v[key] === undefined || (optional && empty(v[key]))) continue;
      const c = canonical(field, v[key], `${at}.${key}`);
      if (optional && c !== null && typeof c === "object" && !Array.isArray(c) && Object.keys(c).length === 0) continue;
      out[key] = c;
    }
    return out;
  }
  if (def.type === "array" && Array.isArray(value)) return value.map((x, i) => canonical(def.element!, x, `${at}[${i}]`));
  if (def.type === "record" && value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([k, x]) => [k, canonical(def.valueType!, x, `${at}.${k}`)]));
  }
  return value;
}

// ---- the texts (D-T10) ----

export type ExportFormat = "yaml" | "json";

/**
 * Whether a string must be quoted so that YAML 1.1 readers (PyYAML, so most of dbt's Python tooling) and YAML 1.2 readers
 * both read it back as the same string: the writer quotes for 1.2; a text such as `no`, `on`, `2026-12-09` or `1_000`
 * is a string in 1.2 but a boolean, a date or a number in 1.1. Only short one-line texts can be read so.
 */
const MAYBE_11 = /^(?:[-+.\d~=<]|(?:y|n|yes|no|true|false|on|off|null)$)/i;
function readsOtherwiseIn11(s: string): boolean {
  // only these shapes resolve to something else in 1.1 (numbers, dates, sexagesimals, .inf, ~, =, <<, the bool and null
  // words); anything else the 1.2 writer already quotes as it must, so the probe's parse runs on few texts
  if (s.length > 64 || s.includes("\n") || !MAYBE_11.test(s)) return false;
  try {
    return parse(s, { version: "1.1", logLevel: "silent" }) !== s;
  } catch {
    return true;
  }
}

/**
 * YAML 1.2, two spaces, block style, no folding, literal blocks, no anchors; every string either YAML version would read
 * as something else double-quoted; UTF-8 text with LF and one final newline.
 */
export function yamlText(file: unknown): string {
  const doc = new Document(file, { version: "1.2", aliasDuplicateObjects: false });
  visit(doc, {
    Scalar(_key, node) {
      if (typeof node.value === "string" && readsOtherwiseIn11(node.value)) node.type = Scalar.QUOTE_DOUBLE;
    },
  });
  return doc.toString({ indent: 2, lineWidth: 0, minContentWidth: 0, blockQuote: "literal" });
}

/** JSON with two spaces and one final newline. */
export const jsonText = (file: unknown): string => `${JSON.stringify(file, null, 2)}\n`;

export const fileText = (file: unknown, format: ExportFormat): string => (format === "yaml" ? yamlText(file) : jsonText(file));
