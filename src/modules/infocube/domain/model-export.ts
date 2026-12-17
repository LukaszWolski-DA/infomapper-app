// InfoCube's section of the model export, `cube` (slice 61, Q1 §1.9, D-T1): facts, dimensions, the dimensional level's
// relationships and the dimensional mappings, through InfoMapper's export contract (`ModelExportContribution`), as
// documents take InfoCube's sections. Built with the writer's own pieces (`ExportRefs`), so an entity, an attribute and
// a relationship read exactly as in InfoMapper's sections. Derived rows (a fact's dimensions and keys, outriggers, the
// unknown member's values with their defaults) come from InfoCube's own index, never a rule of their own here. Pure.

import { z } from "zod";
import type { ExportRefs, ModelExportContribution } from "@/domain/export/contribution";
import { Attribute, ENTITY_HEAD, id, path, Relationship, valueEnum } from "@/domain/export/model-v1";
import { compareText, sortBy } from "@/domain/export/order";
import { CORE_VALUES, type ValueList } from "@/domain/export/values";
import { isDimensional } from "@/domain/model/levels";
import type { WorkspaceSnapshot } from "@/domain/model/workspace-model";
import type { Entity } from "@/domain/types";
import { cubeDocumentFeeds } from "./document-section";
import { cubeIndex } from "./keys";
import { hasTypeConflict, mappingIndex } from "./mappings";
import { unknownFit, unknownValueOf } from "./unknown-member";
import { FACT_TYPE_NAMES, DIM_KIND_NAMES } from "./view";
import type { InfoCubeTable } from "./types";

export const CUBE_EXPORT_TABLES = ["cube_entity", "cube_measure", "cube_key", "cube_mapping", "cube_mapping_input", "cube_attribute"] as const satisfies readonly InfoCubeTable[];
type T = (typeof CUBE_EXPORT_TABLES)[number];

export const CUBE_VALUES = {
  fact_type: Object.fromEntries(
    Object.entries(FACT_TYPE_NAMES).map(([k, label]) => [
      k,
      { label, meaning: { transaction: "One row per event.", periodic: "One row per period and grain, the state at its end.", accumulating: "One row per process instance, updated as it moves on." }[k]! },
    ]),
  ) as ValueList,
  dimension_kind: Object.fromEntries(
    Object.entries(DIM_KIND_NAMES).map(([k, label]) => [k, { label, meaning: { standard: "A dimension of one subject.", junk: "Flags and small codes gathered in one dimension." }[k]! }]),
  ) as ValueList,
  history: {
    keep: { label: "SCD 0", meaning: "A value is kept as first written." },
    overwrite: { label: "SCD 1", meaning: "A change overwrites the value." },
    history: { label: "SCD 2", meaning: "A change adds a version; the history is kept." },
    snapshot: { label: "Snapshot", meaning: "The whole dimension kept per snapshot date, at its period." },
  },
  additivity: {
    additive: { label: "Additive", meaning: "Summed across every dimension." },
    semi: { label: "Semi-additive", meaning: "Not summed across one dimension (`not_additive_across`)." },
    non: { label: "Non-additive", meaning: "Never summed (a ratio, a price)." },
  },
  cube_mapping_kind: {
    direct: { label: "Direct copy", meaning: "One logical attribute copied." },
    transform: { label: "Transformation", meaning: "Logical attributes turned into the value by its rule." },
    lookup: { label: "Lookup", meaning: "A dictionary's attribute read through its relationship; its default when nothing matches." },
  },
} as const satisfies Record<string, ValueList>;

const open = <S extends z.ZodRawShape>(shape: S) => z.object(shape).loose();
const text = (what: string) => z.string().describe(what);

const CubeAttribute = Attribute.extend({
  measure: open({
    additivity: valueEnum("additivity", CUBE_VALUES.additivity),
    not_additive_across: text("For a semi-additive measure: what it is not summed across.").optional(),
  })
    .describe("A fact's measure.")
    .optional(),
});

const head = { ...ENTITY_HEAD, definition: z.string().describe("Its definition: CommonMark of the editor's subset.").optional() };

const Fact = open({
  ...head,
  fact_type: valueEnum("fact_type", CUBE_VALUES.fact_type),
  factless: z.boolean().meta({ description: "Deliberately without measures.", default: false }).optional(),
  grain: text("Its grain, plain text.").optional(),
  aggregate_of: path("The fact it aggregates").optional(),
  aggregate_of_id: id("That fact").optional(),
  attributes: z.array(CubeAttribute).describe("In the model's order.").optional(),
  dimensions: z
    .array(
      open({
        dimension: path("A dimension"),
        dimension_id: id("The dimension"),
        relationship_id: id("The relationship that relates them"),
        role: text("The role the dimension plays here.").optional(),
        key: path("The fact's attribute that carries it").optional(),
        key_id: id("That attribute").optional(),
      }),
    )
    .describe("Its dimensions, one per relationship, by name, then role.")
    .optional(),
});

const Dimension = open({
  ...head,
  kind: valueEnum("dimension_kind", CUBE_VALUES.dimension_kind),
  history: valueEnum("history", CUBE_VALUES.history),
  snapshot_period: text("For a snapshot: its period.").optional(),
  outrigger_of: z.array(open({ dimension: path("A dimension it belongs to"), dimension_id: id("That dimension") })).describe("Derived: the dimensions that refer to it with one at its end.").optional(),
  unknown_member: open({
    values: z
      .array(
        open({
          attribute: path("An attribute's name"),
          attribute_id: id("The attribute"),
          value: text("The unknown member's value: as typed, or the default for its type."),
          fits: z.boolean().meta({ description: "The value fits the attribute's type.", default: true }).optional(),
        }),
      )
      .describe("Every attribute, in order."),
  })
    .describe("The row a fact row gets when its key is empty or has no match; absent when turned off.")
    .optional(),
  attributes: z.array(CubeAttribute).describe("In the model's order.").optional(),
});

const CubeMapping = open({
  id: id("The dimensional mapping"),
  target: path("The fact's or dimension's attribute, `Entity.attribute`"),
  target_id: id("That attribute"),
  kind: valueEnum("cube_mapping_kind", CUBE_VALUES.cube_mapping_kind),
  status: valueEnum("mapping_status", CORE_VALUES.mapping_status),
  rule: text("Its rule, plain text.").optional(),
  inputs: z.array(open({ attribute: path("A logical attribute"), attribute_id: id("It") })).describe("The logical attributes it reads, in order.").optional(),
  lookup: open({
    relationship: path("The dictionary's relationship, `From → To`").optional(),
    relationship_id: id("The relationship").optional(),
    relationship_deleted: z.boolean().meta({ description: "The relationship is deleted.", default: false }).optional(),
    default: text("The value when nothing matches.").optional(),
  })
    .describe("A lookup's relationship and default.")
    .optional(),
  note: text("Its note, plain text.").optional(),
  approved_by: text("Who approved it (a display name).").optional(),
  approved_at: z.string().meta({ format: "date-time", description: "When it was approved." }).optional(),
  type_conflict: z.boolean().meta({ description: "An input's type differs from the target's, and no rule converts it.", default: false }).optional(),
});

export const CubeSection = open({
  facts: z.array(Fact).describe("By name.").optional(),
  dimensions: z.array(Dimension).describe("By name.").optional(),
  relationships: z.array(Relationship).describe("Between facts and dimensions, by their ends' names.").optional(),
  mappings: z.array(CubeMapping).describe("Logical to dimensional, by target.").optional(),
}).describe("InfoCube: the dimensional model, while InfoCube is on.");

function build(snapshot: WorkspaceSnapshot<T>, refs: ExportRefs): Record<string, unknown> {
  const { model, modules } = snapshot;
  const index = cubeIndex({
    entities: model.entities,
    attributes: model.attributes,
    relationships: model.relationships,
    cubeEntities: modules.cube_entity,
    cubeMeasures: modules.cube_measure,
    cubeKeys: modules.cube_key,
    cubeAttributes: modules.cube_attribute,
  });
  const mappings = mappingIndex({
    entities: model.entities,
    attributes: model.attributes,
    cubeMappings: modules.cube_mapping,
    cubeMappingInputs: modules.cube_mapping_input,
    relationships: model.relationships,
  });
  const dimensional = model.entities.filter((e) => e.deleted_at === null && isDimensional(e) && index.cubeOf(e.id));
  const ids = new Set(dimensional.map((e) => e.id));
  const of = (role: "fact" | "dimension") => sortBy(dimensional.filter((e) => index.roleOf(e.id) === role), (e) => e.name);

  const attributes = (e: Entity) =>
    refs.attributesOf(e.id).map((a) => {
      const m = index.measureOf(a.id);
      return { ...refs.attribute(a), measure: m ? { additivity: m.additivity, not_additive_across: m.semi_note ?? undefined } : undefined };
    });

  const facts = of("fact").map((e) => {
    const c = index.cubeOf(e.id)!;
    const base = index.aggregates().baseOf(e.id);
    return {
      ...refs.entityHead(e),
      fact_type: c.fact_type ?? "transaction",
      factless: c.is_factless || undefined,
      grain: c.grain?.trim() || undefined,
      aggregate_of: base ? refs.entityName(base) : undefined,
      aggregate_of_id: base ?? undefined,
      attributes: attributes(e),
      dimensions: index
        .factKeys(e.id)
        .map((k) => ({
          dimension: refs.entityName(k.dimensionId),
          dimension_id: k.dimensionId,
          relationship_id: k.relationshipId,
          role: k.role ?? undefined,
          key: k.key?.name,
          key_id: k.key?.id,
        }))
        .sort((a, b) => compareText(a.dimension, b.dimension) || compareText(a.role ?? "", b.role ?? "") || compareText(a.relationship_id, b.relationship_id)),
    };
  });

  const dimensions = of("dimension").map((e) => {
    const c = index.cubeOf(e.id)!;
    return {
      ...refs.entityHead(e),
      kind: c.dim_kind ?? "standard",
      history: c.history ?? "overwrite",
      snapshot_period: c.history === "snapshot" ? c.snapshot_period?.trim() || undefined : undefined,
      outrigger_of: index
        .outriggers()
        .outOf(e.id)
        .map((d) => ({ dimension: refs.entityName(d), dimension_id: d }))
        .sort((a, b) => compareText(a.dimension, b.dimension) || compareText(a.dimension_id, b.dimension_id)),
      unknown_member: index.unknownOn(e.id)
        ? {
            values: refs.attributesOf(e.id).map((a) => {
              const value = unknownValueOf(index, a);
              return { attribute: a.name, attribute_id: a.id, value, fits: unknownFit(value, a) === null ? undefined : false };
            }),
          }
        : undefined,
      attributes: attributes(e),
    };
  });

  const relationships = sortBy(
    model.relationships.filter((r) => r.deleted_at === null && ids.has(r.from_entity_id) && ids.has(r.to_entity_id)),
    (r) => refs.entityName(r.from_entity_id),
    (r) => refs.entityName(r.to_entity_id),
    (r) => r.label ?? "",
  ).map(refs.relationship);

  const live = modules.cube_mapping.filter((m) => m.deleted_at === null && mappings.attribute(m.attribute_id) && ids.has(mappings.attribute(m.attribute_id)!.entity_id));
  const cubeMappings = sortBy(live, (m) => refs.attributePath(m.attribute_id)).map((m) => {
    const relationshipLive = m.lookup_relationship_id ? model.relationships.some((r) => r.id === m.lookup_relationship_id && r.deleted_at === null) : false;
    return {
      id: m.id,
      target: refs.attributePath(m.attribute_id),
      target_id: m.attribute_id,
      kind: m.kind,
      status: m.status,
      rule: m.rule_expression?.trim() || undefined,
      inputs: mappings
        .inputsOf(m.id)
        .filter((i) => mappings.attribute(i.attribute_id))
        .map((i) => ({ attribute: refs.attributePath(i.attribute_id), attribute_id: i.attribute_id })),
      lookup:
        m.kind === "lookup"
          ? {
              relationship: m.lookup_relationship_id ? refs.relationshipPath(m.lookup_relationship_id) : undefined,
              relationship_id: m.lookup_relationship_id ?? undefined,
              relationship_deleted: m.lookup_relationship_id && !relationshipLive ? true : undefined,
              default: m.lookup_default?.trim() || undefined,
            }
          : undefined,
      note: m.note?.trim() || undefined,
      approved_by: m.status === "approved" ? refs.personName(m.approved_by) : undefined,
      approved_at: m.status === "approved" ? (m.approved_at ?? undefined) : undefined,
      type_conflict: hasTypeConflict(mappings, m) || undefined,
    };
  });

  return { facts, dimensions, relationships, mappings: cubeMappings };
}

const lengthOf = (section: Record<string, unknown>, key: string) => (Array.isArray(section[key]) ? (section[key] as unknown[]).length : 0);

export const CUBE_MODEL_EXPORT: ModelExportContribution<T> = {
  module: "infocube",
  key: "cube",
  tables: CUBE_EXPORT_TABLES,
  shape: CubeSection,
  values: CUBE_VALUES,
  // as a document's section (`available`): the state's own switch
  on: (snapshot) => snapshot.workspace.infocube,
  feeds: (snapshot) => cubeDocumentFeeds(snapshot),
  build,
  counts: (section) => ({ facts: lengthOf(section, "facts"), dimensions: lengthOf(section, "dimensions") }),
};
