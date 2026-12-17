// The format `ldm/v1` (slice 62, AD-49, D-T1): the logical part of `model/v1`'s one description (`../export/model-v1.ts`)
// as a person or an AI agent writes it. The same objects and field names, with three changes only: every `id` and
// every `_id` is optional (D-S3: when given, it resolves references inside the file and is never stored), a reference
// is the name of an object of the file, and the head is `infomapper` with an optional `dictionaries`. A `model/v1` file
// is valid input (D-S2). Plain shapes, as model/v1's; the reader (`read.ts`) and the plan (`plan.ts`) hold the rules.
// Pure.

import { z } from "zod";
import { Attribute, Concept, Entity, Relationship, Stereotype } from "../export/model-v1";
import { CORE_VALUES, type ValueList } from "../export/values";

export const LDM_FORMAT = "ldm/v1";
/** The heads the import reads (D-S2): its own, and the whole model's export (slice 61). */
export const LDM_HEADS = ["ldm/v1", "model/v1"] as const;
/** The `$id` of the schema the dialog gives. */
export const LDM_SCHEMA_ID = "infomapper:ldm/v1";
/** The largest text read (D-S14): 10 MB, refused before reading. */
export const LDM_MAX_TEXT = 10 * 1024 * 1024;

const fileId = (what: string) =>
  z.string().describe(`Optional: ${what}'s id in this file, any text, unique in the file. Only references inside the file use it; the import gives every object a new id.`);
const ref = (what: string) => z.string().describe(`${what}, by its name in this file.`);
/** A closed list as model/v1's (the same codes and labels), its description for a writer of this file. */
const closed = (list: ValueList, description: string) =>
  z.enum(Object.keys(list) as [string, ...string[]]).meta({ description, "x-labels": Object.fromEntries(Object.entries(list).map(([k, w]) => [k, w.label])) });
const definition = (what: string) => z.string().describe(`${what}: plain text, or Markdown (paragraphs, bold, italic, lists, links).`);
const refId = (what: string) => z.string().describe(`Optional: ${what}'s \`id\` in this file; when given it wins over the name.`);

export const LdmAttribute = Attribute.extend({
  id: fileId("The attribute").optional(),
  type: closed(CORE_VALUES.data_type, "Its data type; `length` for a string, `precision` and `scale` for a decimal, `custom_type` for a custom one."),
  definition: definition("Its definition").optional(),
  copy_of: ref("The attribute it is a copy of, `Entity.attribute`; it follows that one's type and personal data").optional(),
  copy_of_id: refId("That attribute").optional(),
  nullable: z.boolean().meta({ description: "May be empty. Absent: true, but false for a primary key.", default: true }).optional(),
});

export const LdmEntity = Entity.extend({
  id: fileId("The entity").optional(),
  concept: ref("Its concept"),
  concept_id: refId("Its concept").optional(),
  stereotype: z.string().describe("A stereotype's code of the workspace. Absent: the workspace's first.").optional(),
  definition: definition("Its definition").optional(),
  attributes: z.array(LdmAttribute).describe("In the order they are listed. Write no foreign keys: the import copies them from the relationships.").optional(),
});

export const LdmConcept = Concept.extend({ id: fileId("The concept").optional(), definition: definition("Its definition").optional() });

export const LdmRelationship = Relationship.extend({
  id: fileId("The relationship").optional(),
  from: ref("The entity at its from end"),
  from_id: refId("That entity").optional(),
  to: ref("The entity at its to end"),
  to_id: refId("That entity").optional(),
  from_cardinality: closed(CORE_VALUES.cardinality, "How many of the from entity one of the to entity has."),
  to_cardinality: closed(CORE_VALUES.cardinality, "How many of the to entity one of the from entity has."),
  from_role: z.string().describe("The role of the entity at the from end; for a relationship to itself, the one end's role names the copied key.").optional(),
});

/** The head and the logical sections; any other key of a `model/v1` file is ignored with a warning (D-S4). */
export const LDM_SHAPE = {
  infomapper: z.enum(LDM_HEADS).describe("The format: `ldm/v1` (or `model/v1`, a whole model's export)."),
  dictionaries: z
    .object({ stereotypes: z.array(Stereotype).describe("A `model/v1` file's stereotypes: a code the workspace lacks is matched by its name here.").optional() })
    .loose()
    .describe("Optional; only `stereotypes` is read.")
    .optional(),
  concepts: z.array(LdmConcept).describe("At least one; every entity belongs to a concept of the file."),
  entities: z.array(LdmEntity).describe("The logical model's entities.").optional(),
  relationships: z.array(LdmRelationship).describe("Between entities of the file.").optional(),
};

export const LdmV1 = z.object(LDM_SHAPE).loose();

/** The keys the reader knows on each kind of object: the shapes' own (D-T2). */
export const LDM_KEYS = {
  head: Object.keys(LDM_SHAPE),
  concept: Object.keys(LdmConcept.shape),
  entity: Object.keys(LdmEntity.shape),
  attribute: Object.keys(LdmAttribute.shape),
  relationship: Object.keys(LdmRelationship.shape),
} as const;

/** A `model/v1` file's other sections (D-S4): read silently (the head), or ignored with one warning each (the rest). */
export const MODEL_V1_HEAD_KEYS = ["format_revision", "state", "workspace"] as const;
export const MODEL_V1_OTHER_SECTIONS = ["sources", "mappings", "requirements", "projects", "cube"] as const;
