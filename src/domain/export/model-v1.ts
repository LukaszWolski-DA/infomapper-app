// The format `model/v1` (slice 61, AD-49 as proposed, D-T1, D-T11): one description from which the writer's key order,
// the JSON Schema and (slice 62) the `ldm/v1` reader come. Plain shapes only (no transforms, no refinements: JSON
// Schema cannot carry them); the rules between objects are `check.ts`. Every object is open (`loose`): within v1 fields
// are only added, and a reader ignores what it does not know. A field that is absent holds its default (`meta.default`)
// or nothing. Keys in the order given here are the order in the file. Pure.

import { z } from "zod";
import { CORE_VALUES, type ValueList } from "./values";

export const FORMAT = "model/v1";
/** The changelog's last entry this writer knows (`docs/formats/model-v1.md`): additive changes within v1. */
export const FORMAT_REVISION = 1;

const codes = (list: ValueList) => Object.keys(list) as [string, ...string[]];
/** A closed list as an enum, its words in the schema. */
export const valueEnum = (name: string, list: ValueList, extra: Record<string, unknown> = {}) =>
  z.enum(codes(list)).meta({ description: `One of \`dictionaries.values.${name}\`.`, "x-labels": Object.fromEntries(Object.entries(list).map(([k, w]) => [k, w.label])), ...extra });

export const id = (what: string) => z.string().meta({ format: "uuid", description: `${what}'s id: the app's UUID, stable for the object's life.` });
export const path = (what: string) => z.string().describe(`${what}, readable (for people and diffs); follow the id, never the name.`);
const text = (what: string) => z.string().describe(what);
const markdown = (what: string) => z.string().describe(`${what}: CommonMark of the editor's subset (the format's doc, "Rich text").`);
const flag = (what: string, dflt: boolean) => z.boolean().meta({ description: what, default: dflt });
const time = (what: string) => z.string().meta({ format: "date-time", description: `${what}, ISO 8601 in UTC.` });
const count = (what: string) => z.number().int().nonnegative().describe(what);
const open = <S extends z.ZodRawShape>(shape: S) => z.object(shape).loose();

// ---- references: `{kind}` with its path and `{kind}_id` ----

export const EntityRef = open({ entity: path("The entity's name"), entity_id: id("The entity") });
export const AttributeRef = open({ attribute: path("`Entity.attribute`"), attribute_id: id("The attribute") });
export const TableRef = open({ table: path("`system:database.schema.table`"), table_id: id("The table") });
export const ColumnRef = open({ column: path("`system:database.schema.table.column`"), column_id: id("The column") });
export const RequirementRef = open({ requirement: path("The requirement's key"), requirement_id: id("The requirement") });

// ---- head ----

const Head = {
  infomapper: z.literal(FORMAT).describe("The format and its major version."),
  format_revision: z.number().int().positive().describe("The changelog's entry the writer knew; a newer file may hold fields an older reader ignores."),
  state: open({
    kind: z.enum(["live", "baseline"]).describe("The live model, or a baseline's content."),
    changed_at: time("Live: the newest change of what the file holds (the model, requirements, projects, canvas names and membership; never layout). A baseline: when it was taken"),
    name: text("The baseline's name.").optional(),
    id: id("The baseline").optional(),
    note: text("The baseline's note.").optional(),
  }).describe("What the file describes. Nothing in the file says when it was downloaded, so two exports of one state are the same bytes."),
  workspace: open({
    name: text("The workspace's name (today's, also for a baseline)."),
    id: id("The workspace"),
    client: text("The client's name.").optional(),
    description: text("The workspace's description.").optional(),
    settings: open({
      documentation_language: z.enum(["en", "pl", "de"]).describe("The documentation language (today's, also for a baseline): the built-in names and definitions are written in it."),
      data_vault_mode: z.boolean().describe("Data Vault 2.0 mode."),
      four_eyes: z.boolean().describe("Four-eyes: an approval by someone other than the last editor."),
      modules: z.array(z.string()).describe("The modules on in this state: `infocube` (the state's own setting), `infodoc` (today's)."),
    }),
  }),
};

// ---- dictionaries ----

const Stereotype = open({
  code: z.string().describe("What entities keep: never changes."),
  name: text("Its name in the workspace."),
  definition: text("What it means, plain text.").optional(),
  origin: valueEnum("stereotype_origin", CORE_VALUES.stereotype_origin),
});

const Classification = open({
  name: text("Its name in the workspace."),
  id: id("The classification"),
  code: z.string().describe("Its code; built-in ones' codes are read by the app's rules. Absent for an own one without a code.").optional(),
  scope: valueEnum("classification_scope", CORE_VALUES.classification_scope),
  origin: valueEnum("classification_origin", CORE_VALUES.classification_origin),
  definition: text("What it means, plain text.").optional(),
});

const ValueWordSchema = open({ label: text("Its label."), meaning: text("What it means.") });

export const Dictionaries = open({
  naming_conventions: text("The workspace's naming conventions, plain text.").optional(),
  stereotypes: z.array(Stereotype).describe("The workspace's entity stereotypes, by name."),
  classifications: z.array(Classification).describe("The workspace's classifications, by scope, then name."),
  values: z
    .record(z.string(), z.record(z.string(), ValueWordSchema))
    .describe("Every closed list the file uses: each code with its label and meaning (English, the format's words)."),
});

// ---- the logical model (`ldm/v1`'s part, slice 62) ----

export const Attribute = open({
  name: text("Its name."),
  id: id("The attribute"),
  alias: text("Its alias.").optional(),
  type: valueEnum("data_type", CORE_VALUES.data_type),
  custom_type: text("A platform's own type, for `custom`.").optional(),
  length: z.number().int().describe("Its length.").optional(),
  precision: z.number().int().describe("Its precision.").optional(),
  scale: z.number().int().describe("Its scale.").optional(),
  primary_key: flag("Part of the primary key.", false).optional(),
  foreign_key: flag("A foreign key.", false).optional(),
  business_key: flag("A business key.", false).optional(),
  personal_data: flag("Holds personal data (a flag only; the model holds no values).", false).optional(),
  nullable: flag("May be empty.", true).optional(),
  definition: markdown("Its definition").optional(),
  copy_of: path("The attribute it was pasted from, `Entity.attribute`; it follows that one's type and personal data").optional(),
  copy_of_id: id("The original").optional(),
  copy_of_deleted: flag("The original is deleted.", false).optional(),
  calculated: open({
    rule: text("The rule, plain text.").optional(),
    inputs: z.array(open({ attribute: path("An attribute of the same entity"), attribute_id: id("The input") })).describe("Its inputs, in order.").optional(),
  })
    .describe("Calculated from other attributes of its entity.")
    .optional(),
});

/** An entity's own fields before its attributes; a module's dimensional entity takes them too (`cube`). */
export const ENTITY_HEAD = {
  name: text("Its name."),
  id: id("The entity"),
  alias: text("Its alias.").optional(),
  concept: path("Its concept's name"),
  concept_id: id("The concept"),
};

export const Entity = open({
  ...ENTITY_HEAD,
  stereotype: z.string().describe("A code of `dictionaries.stereotypes`."),
  definition: markdown("Its definition").optional(),
  attributes: z.array(Attribute).describe("In the model's order.").optional(),
});

export const Concept = open({
  name: text("Its name."),
  id: id("The concept"),
  definition: markdown("Its definition").optional(),
});

export const Relationship = open({
  id: id("The relationship"),
  from: path("The entity at its from end"),
  from_id: id("That entity"),
  to: path("The entity at its to end"),
  to_id: id("That entity"),
  label: text("Its label.").optional(),
  from_cardinality: valueEnum("cardinality", CORE_VALUES.cardinality),
  to_cardinality: valueEnum("cardinality", CORE_VALUES.cardinality),
  from_role: text("The role of the entity at the from end.").optional(),
  to_role: text("The role of the entity at the to end.").optional(),
  description: text("Its description, plain text.").optional(),
});

// ---- sources ----

const classifications = z.array(z.string()).describe("Codes, or names of those without one, of `dictionaries.classifications` (by name).");

export const Column = open({
  name: text("Its name in the source."),
  id: id("The column"),
  ordinal: z.number().int().describe("Its place in the table."),
  type: text("The physical type as the source names it."),
  length: z.union([z.number().int(), z.literal("max")]).describe("Its length; `max` for the source's maximum.").optional(),
  precision: z.number().int().describe("Its precision.").optional(),
  scale: z.number().int().describe("Its scale.").optional(),
  nullable: flag("May be empty.", true).optional(),
  primary_key: flag("Part of the source's primary key.", false).optional(),
  foreign_key: flag("A foreign key in the source.", false).optional(),
  default: text("Its default value as the source gives it.").optional(),
  comment: text("The source's own comment.").optional(),
  note: markdown("The modeller's note").optional(),
  status: valueEnum("source_status", CORE_VALUES.source_status, { default: "present" }).optional(),
  missing_since: time("Missing since").optional(),
  retired_since: time("Retired since").optional(),
  not_needed: flag("The modeller decided it is not needed.", false).optional(),
  classifications: classifications.optional(),
});

export const Table = open({
  name: text("Its name in the source."),
  id: id("The table"),
  database: text("Its database.").optional(),
  schema: text("Its schema.").optional(),
  object_type: valueEnum("source_object_type", CORE_VALUES.source_object_type),
  file_format: text("A file's format (`csv`, `xlsx`…).").optional(),
  row_count: z.number().int().describe("Rows, as the last import read it.").optional(),
  comment: text("The source's own comment.").optional(),
  note: markdown("The modeller's note").optional(),
  status: valueEnum("source_status", CORE_VALUES.source_status, { default: "present" }).optional(),
  missing_since: time("Missing since").optional(),
  retired_since: time("Retired since").optional(),
  classifications: classifications.optional(),
  columns: z.array(Column).describe("In the table's order.").optional(),
});

export const SourceSystem = open({
  name: text("Its name."),
  id: id("The system"),
  description: text("Its description, plain text.").optional(),
  tables: z.array(Table).describe("By path.").optional(),
});

export const SourceRelationship = open({
  name: text("Its name in the source."),
  id: id("The source relationship"),
  from: path("The table with the key"),
  from_id: id("That table"),
  to: path("The table it refers to"),
  to_id: id("That table"),
  kind: valueEnum("source_relationship_kind", CORE_VALUES.source_relationship_kind),
  status: z.enum(["present", "missing"]).meta({ description: "One of `dictionaries.values.source_status`.", default: "present" }).optional(),
  columns: z.array(open({ from: text("A column of the from table."), from_id: id("That column"), to: text("A column of the to table."), to_id: id("That column") })).describe("In key order."),
});

export const Sources = open({
  systems: z.array(SourceSystem).describe("By name."),
  relationships: z.array(SourceRelationship).describe("Foreign keys between source tables, by from table, then name.").optional(),
});

// ---- mappings ----

const approval = {
  approved_by: text("Who approved it (a display name).").optional(),
  approved_at: time("When it was approved").optional(),
};

export const Mapping = open({
  id: id("The mapping"),
  target: path("The attribute it feeds, `Entity.attribute`"),
  target_id: id("That attribute"),
  kind: valueEnum("mapping_kind", CORE_VALUES.mapping_kind),
  status: valueEnum("mapping_status", CORE_VALUES.mapping_status),
  rule: text("Its rule, plain text.").optional(),
  inputs: z.array(ColumnRef).describe("The columns it reads, in order.").optional(),
  note: markdown("Its note").optional(),
  review_reason: text("Why an import sent it back to review.").optional(),
  ...approval,
  type_check: open({
    ok: z.boolean().describe("Every input fits the target's type (a transformation with a rule always does)."),
    problems: z.array(open({ column: path("The column"), column_id: id("The column"), message: text("Why it does not fit.") })).optional(),
  }).describe("The app's type check (D-31), as the mapping's panel shows it."),
});

// ---- requirements ----

const LinkTarget = open({
  entity: path("A linked entity (any level)").optional(),
  entity_id: id("The entity").optional(),
  attribute: path("A linked attribute, `Entity.attribute`").optional(),
  attribute_id: id("The attribute").optional(),
  mapping: path("A linked mapping, by its target").optional(),
  mapping_id: id("The mapping").optional(),
  table: path("A linked table").optional(),
  table_id: id("The table").optional(),
  column: path("A linked column").optional(),
  column_id: id("The column").optional(),
}).describe("Exactly one target pair.");

const CoverageItem = open({
  entity: path("An entity item").optional(),
  entity_id: id("The entity").optional(),
  attribute: path("An attribute item").optional(),
  attribute_id: id("The attribute").optional(),
  state: valueEnum("coverage_state", CORE_VALUES.coverage_state),
  reason: valueEnum("gap_reason", CORE_VALUES.gap_reason).optional(),
});

export const Requirement = open({
  key: text("Its key."),
  id: id("The requirement"),
  name: text("Its name."),
  kind: valueEnum("requirement_kind", CORE_VALUES.requirement_kind),
  status: valueEnum("requirement_status", CORE_VALUES.requirement_status),
  priority: valueEnum("requirement_priority", CORE_VALUES.requirement_priority),
  owner: text("Its owner, free text.").optional(),
  external_ref: text("A reference elsewhere (a ticket).").optional(),
  part_of: path("The key of the requirement it is part of").optional(),
  part_of_id: id("That requirement").optional(),
  expression: text("Its expression (business and data quality rules).").optional(),
  severity: valueEnum("requirement_severity", CORE_VALUES.requirement_severity).optional(),
  description: markdown("Its description").optional(),
  links: z.array(LinkTarget).describe("What it is traced to, by path.").optional(),
  coverage: open({
    covered: count("Items covered."),
    total: count("Items in its scope."),
    done: z.boolean().describe("At least one item, and every item covered."),
    items: z.array(CoverageItem).describe("Every item, entities first, then attributes in the model's order.").optional(),
  }).describe("Coverage as the app computes it (D-31), with InfoCube's feeds while it is on."),
});

// ---- projects (D-S2 (b)) ----

export const Project = open({
  name: text("Its name."),
  id: id("The project"),
  description: text("Its description.").optional(),
  canvases: z.array(open({ name: text("A canvas's name."), id: id("The canvas") })).describe("Its canvases, by name.").optional(),
  entities: z.array(EntityRef).describe("The entities on its canvases (any level), by name.").optional(),
  tables: z.array(TableRef).describe("The source tables on its canvases, by path.").optional(),
  requirements: z.array(RequirementRef).describe("The requirements on its canvases, by key.").optional(),
});

// ---- the whole file ----

/** InfoMapper's part of the file; the composition root adds the modules' sections after `projects`. */
export const CORE_SHAPE = {
  ...Head,
  dictionaries: Dictionaries,
  concepts: z.array(Concept).describe("By name.").optional(),
  entities: z.array(Entity).describe("The logical model's entities, by name.").optional(),
  relationships: z.array(Relationship).describe("Between logical entities, by their ends' names.").optional(),
  sources: Sources.optional(),
  mappings: z.array(Mapping).describe("Source to logical, by target.").optional(),
  requirements: z.array(Requirement).describe("By key.").optional(),
  projects: z.array(Project).describe("By name.").optional(),
};

/** The file as InfoMapper alone describes it (no module section). */
export const CoreModelV1 = open(CORE_SHAPE);

/** The `$id` of the schema the app writes and serves. */
export const SCHEMA_ID = "infomapper:model/v1";
