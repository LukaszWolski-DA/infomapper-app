// The three files the dialog gives (slice 62, L5, AC-2, §10): the template, the instructions for an AI agent and the JSON
// Schema, made at the click for one workspace (its stereotypes with their definitions, the types, its documentation
// language, naming conventions and Data Vault 2.0 mode), all from the one description (`format.ts`), in model/v1's names
// only (D-S1). A test reads the template and the instructions' example back with no error and no warning. Pure.

import { Document, isMap, isScalar, isSeq, type Pair, type YAMLMap } from "yaml";
import { z } from "zod";
import { CORE_VALUES } from "../export/values";
import { exportFileName } from "../markdown/markdown";
import { judgeName, namingRulesInWords, rulesByKind, type NamingRuleShape } from "../model/naming";
import { CORE_NAMING_KINDS, LOGICAL_TYPES, LOGICAL_TYPE_DESCRIPTION, type DocLanguage, type NamingRuleKind } from "../types";
import { LDM_FORMAT, LDM_SCHEMA_ID, LdmAttribute, LdmConcept, LdmEntity, LdmRelationship, LdmV1 } from "./format";

export interface LdmFacts {
  workspace: string;
  language: DocLanguage;
  dataVault: boolean;
  namingConventions: string | null;
  /** In the list's order; the first is the default. */
  stereotypes: readonly { code: string; name: string; definition: string | null }[];
  /** The browser's day, `yyyy-mm-dd`, written in the template's first lines. */
  day: string;
  /** Slice 63 (N8): the workspace's naming rules, listed in plain words and followed by the example. */
  namingRules?: readonly NamingRuleShape[];
}

/** The rules in plain words for a logical file: InfoMapper's kinds only (a file holds no facts or dimensions). */
const rulesInWords = (facts: LdmFacts): string[] => namingRulesInWords(rulesByKind(facts.namingRules), CORE_NAMING_KINDS);

const LANGUAGE: Record<DocLanguage, string> = { en: "English", pl: "Polish", de: "German" };

export const ldmFileNames = (workspace: string) => ({
  template: exportFileName(`ldm ${workspace}`, "yaml", "ldm"),
  instructions: exportFileName(`ldm ${workspace} instructions`, "md", "ldm-instructions"),
  schema: exportFileName(`ldm ${workspace}`, "schema.json", "ldm"),
});

// ---- the fields as the description gives them ----

type Shape = Record<string, z.ZodType>;
interface FieldDoc {
  key: string;
  required: boolean;
  description: string;
}
const inner = (s: z.ZodType): z.ZodType => (s instanceof z.ZodOptional ? (s.unwrap() as z.ZodType) : s);
const fieldDoc = (shape: Shape, key: string): FieldDoc => {
  const s = shape[key]!;
  return { key, required: !(s instanceof z.ZodOptional), description: inner(s).description ?? "" };
};

/** The fields a writer fills, per kind, in the description's order; ids and a copy's links are read, not asked for. */
const WRITTEN = {
  concept: ["name", "definition"],
  entity: ["name", "alias", "concept", "stereotype", "definition", "attributes"],
  attribute: ["name", "alias", "type", "custom_type", "length", "precision", "scale", "primary_key", "business_key", "personal_data", "nullable", "definition"],
  relationship: ["from", "to", "label", "from_cardinality", "to_cardinality", "from_role", "to_role", "description"],
} as const;
const SHAPES = { concept: LdmConcept.shape, entity: LdmEntity.shape, attribute: LdmAttribute.shape, relationship: LdmRelationship.shape } as unknown as Record<keyof typeof WRITTEN, Shape>;
const fieldsOf = (kind: keyof typeof WRITTEN): FieldDoc[] => WRITTEN[kind].map((k) => fieldDoc(SHAPES[kind], k));

const CARDINALITIES = Object.keys(CORE_VALUES.cardinality);
const firstSentence = (s: string) => s.replace(/`/g, "").split(/(?<=\.)\s/)[0]!;

// ---- the example: a small bike rental, the same in the template and the instructions ----

function example(facts: LdmFacts) {
  const first = facts.stereotypes[0]?.code ?? "object";
  const link = facts.stereotypes.find((s) => s.code === "link")?.code ?? first;
  return followingRules(facts, {
    infomapper: LDM_FORMAT,
    concepts: [
      { name: "Customer", definition: "Everyone who rents a bike, with an account." },
      { name: "Rental", definition: "One ride from a pick-up to a return." },
    ],
    entities: [
      {
        name: "Customer",
        alias: "Rider",
        concept: "Customer",
        stereotype: first,
        definition: "A person with an account who rents bikes.",
        attributes: [
          { name: "customer_id", type: "integer", primary_key: true },
          // slice 63: the business key is the customer's number (it ends with a business key suffix of the preset)
          { name: "customer_number", type: "string", length: 20, business_key: true, nullable: false, definition: "The number on the customer's card." },
          { name: "email", type: "string", length: 100, personal_data: true, nullable: false, definition: "The address we send receipts to." },
          { name: "registered_on", type: "date", nullable: false },
        ],
      },
      {
        name: "Rental",
        concept: "Rental",
        stereotype: link,
        definition: "One ride of one customer, from its start to its end.",
        attributes: [
          { name: "rental_id", type: "integer", primary_key: true },
          { name: "started_at", type: "datetime", nullable: false },
          { name: "price", type: "decimal", precision: 8, scale: 2 },
        ],
      },
    ],
    relationships: [
      { from: "Customer", to: "Rental", label: "rents", from_cardinality: "1", to_cardinality: "0..n" },
      { from: "Customer", to: "Customer", label: "refers", from_cardinality: "0..1", to_cardinality: "0..n", from_role: "referred_by" },
    ],
  });
}

type ExampleAttribute = { name: string; primary_key?: boolean; business_key?: boolean } & Record<string, unknown>;
type ExampleFile = {
  infomapper: string;
  concepts: { name: string; definition: string }[];
  entities: ({ name: string; concept: string; attributes: ExampleAttribute[] } & Record<string, unknown>)[];
  relationships: ({ from: string; to: string; label: string } & Record<string, unknown>)[];
};

/**
 * The example written by the workspace's naming rules (slice 63, N8): every name the rules would rename gets its
 * proposal, references follow; a name without a proposal stays. Without rules the example is as before.
 */
function followingRules(facts: LdmFacts, file: ExampleFile): ExampleFile {
  const rules = rulesByKind(facts.namingRules);
  if (!rules.size) return file;
  const to = (kind: NamingRuleKind, name: string, keys?: Parameters<typeof judgeName>[2]) => judgeName(rules.get(kind), name, keys)?.proposal ?? name;
  const concept = new Map(file.concepts.map((c) => [c.name, to("concept", c.name)]));
  const entity = new Map(file.entities.map((e) => [e.name, to("entity", e.name)]));
  return {
    ...file,
    concepts: file.concepts.map((c) => ({ ...c, name: concept.get(c.name)! })),
    entities: file.entities.map((e) => {
      const pks = e.attributes.filter((a) => a.primary_key).length;
      return {
        ...e,
        name: entity.get(e.name)!,
        concept: concept.get(e.concept) ?? e.concept,
        attributes: e.attributes.map((a) => ({
          ...a,
          name: to("attribute", a.name, { primaryKey: !!a.primary_key, singlePrimaryKey: !!a.primary_key && pks === 1, businessKey: !!a.business_key, foreignOrCopy: false }),
        })),
      };
    }),
    relationships: file.relationships.map((r) => ({ ...r, from: entity.get(r.from) ?? r.from, to: entity.get(r.to) ?? r.to, label: to("relationship", r.label) })),
  };
}

// ---- the template ----

/** One line per field, from the description, with the workspace's values where the field has a closed list. */
function commentOf(kind: keyof typeof WRITTEN, key: string, facts: LdmFacts): string {
  const f = fieldDoc(SHAPES[kind], key);
  const need = f.required ? "required" : "optional";
  switch (`${kind}.${key}`) {
    case "entity.stereotype":
      return ` ${need}, default ${facts.stereotypes[0]?.code ?? "object"}; one of: ${facts.stereotypes.map((s) => `${s.code} (${s.name})`).join(", ")}`;
    case "attribute.type":
      return ` ${need}; one of: ${LOGICAL_TYPES.join(", ")}`;
    case "relationship.from_cardinality":
    case "relationship.to_cardinality":
      return ` ${need}; one of: ${CARDINALITIES.join(", ")}. ${firstSentence(f.description)}`;
    default:
      return ` ${need}. ${firstSentence(f.description)}`;
  }
}

function comment(map: YAMLMap, kind: keyof typeof WRITTEN, facts: LdmFacts) {
  for (const pair of map.items as Pair[]) {
    const key = String(isScalar(pair.key) ? pair.key.value : pair.key);
    if (isScalar(pair.value)) pair.value.comment = commentOf(kind, key, facts);
    else if (isScalar(pair.key)) pair.key.commentBefore = commentOf(kind, key, facts);
    if (kind === "entity" && key === "attributes" && isSeq(pair.value)) for (const a of pair.value.items) if (isMap(a)) comment(a, "attribute", facts);
  }
}

const commentLines = (text: string) =>
  text
    .split(/\r?\n/)
    .map((l) => `#   ${l}`.trimEnd())
    .join("\n");

export function ldmTemplate(facts: LdmFacts): string {
  const doc = new Document(example(facts));
  const top = doc.contents as YAMLMap;
  for (const pair of top.items as Pair[]) {
    const key = String((pair.key as { value: unknown }).value);
    const kind = key === "concepts" ? "concept" : key === "entities" ? "entity" : key === "relationships" ? "relationship" : null;
    if (key === "infomapper") (pair.value as { comment?: string }).comment = " required, keep it as it is";
    if (!kind || !isSeq(pair.value)) continue;
    // each section's comments on its first object only: the rest is the same shape
    const firstItem = pair.value.items[0];
    if (isMap(firstItem)) comment(firstItem, kind, facts);
  }
  const head = [
    `InfoMapper logical model, format ${LDM_FORMAT}.`,
    `Made for the workspace "${facts.workspace}" on ${facts.day}. Write names, definitions and labels in ${LANGUAGE[facts.language]}.`,
    "Fill it in, save it as .yaml (or .json with the same structure) and import it in InfoMapper:",
    "  Model tab, Import model…  Everything in the file is created new on the open canvas.",
    "A name the workspace already has gets the suffix _IMP (then _IMP2, _IMP3).",
    "References (an entity's concept, a relationship's ends) use the names written in this file.",
    "Write no foreign keys: the import copies the one side's primary key onto the many side of every relationship.",
    facts.dataVault ? "Data Vault 2.0 mode is on: mark the attribute that identifies each core entity with business_key: true." : null,
  ].filter((l): l is string => l !== null);
  const words = rulesInWords(facts);
  const rules = words.length ? `#\n# Naming rules the app checks (follow them exactly):\n${words.map((l) => `#   ${l}`).join("\n")}\n` : "";
  const conventions = facts.namingConventions?.trim() ? `#\n# This workspace's naming conventions:\n${commentLines(facts.namingConventions.trim())}\n` : "";
  return `${head.map((l) => `# ${l}`).join("\n")}\n${rules}${conventions}\n${doc.toString({ lineWidth: 0 })}`;
}

// ---- the instructions for an AI agent ----

const table = (rows: FieldDoc[]) =>
  ["| Field | Required | What it holds |", "| --- | --- | --- |", ...rows.map((f) => `| \`${f.key}\` | ${f.required ? "yes" : "no"} | ${f.description.replace(/\|/g, "\\|").replace(/\n/g, " ")} |`)].join("\n");

export function ldmInstructions(facts: LdmFacts): string {
  const first = facts.stereotypes[0]?.code ?? "object";
  const exampleText = new Document(example(facts)).toString({ lineWidth: 0 });
  const conventions = facts.namingConventions?.trim()
    ? `- This workspace's naming conventions (follow them):\n${facts.namingConventions
        .trim()
        .split(/\r?\n/)
        .map((l) => `  ${l}`)
        .join("\n")}`
    : null;
  // slice 63 (N8, prototype 20): the rules the app checks, in plain words, before the text
  const words = rulesInWords(facts);
  const naming = [
    words.length ? `- Naming rules the app checks (follow them exactly):\n${words.map((l) => `  - ${l}`).join("\n")}` : null,
    conventions ?? (words.length ? null : "- No naming conventions are set: use snake_case for attributes and Title Case for entities and concepts."),
  ]
    .filter((l) => l !== null)
    .join("\n");
  return `# Instructions: write an InfoMapper logical model file (${LDM_FORMAT})

You are helping a data modeller. From the description you are given, write ONE file in YAML that InfoMapper can import.
Answer with the file only, in one code block, nothing before or after it.

## The goal

A logical data model: business concepts, the entities in them, their attributes, and the relationships between entities.
No physical details (schemas, indexes, technical columns), no source systems, no mappings.

## The workspace

- Workspace: ${facts.workspace}
- Write names, definitions and labels in ${LANGUAGE[facts.language]}.
- Data Vault 2.0 mode is ${facts.dataVault ? "on: mark the attribute that identifies each core entity with `business_key: true`." : "off."}
${naming}

## The structure

The file has four keys: \`infomapper: ${LDM_FORMAT}\`, then \`concepts\`, \`entities\` (each with its \`attributes\`) and \`relationships\`.

### concepts

${table(fieldsOf("concept"))}

### entities

${table(fieldsOf("entity"))}

### attributes (under an entity)

${table(fieldsOf("attribute"))}

### relationships

${table(fieldsOf("relationship"))}

## The values

Stereotypes (\`stereotype\`, the code; default \`${first}\`):
${facts.stereotypes.map((s) => `- \`${s.code}\`: ${s.name}${s.definition ? `. ${s.definition}` : ""}`).join("\n")}

Types (\`type\`):
${LOGICAL_TYPES.map((t) => `- \`${t}\`: ${LOGICAL_TYPE_DESCRIPTION[t]}`).join("\n")}

Give \`length\` to a \`string\` where it matters (\`length: 100\`), \`precision\` and \`scale\` to a \`decimal\` (\`precision: 12\`, \`scale: 2\`), and \`custom_type\` to a \`custom\` one.

Cardinalities (\`from_cardinality\`, \`to_cardinality\`):
${Object.entries(CORE_VALUES.cardinality)
  .map(([k, v]) => `- \`"${k}"\`: ${v.label}. ${v.meaning}`)
  .join("\n")}

## Rules

1. The first key is \`infomapper: ${LDM_FORMAT}\`.
2. Every entity belongs to exactly one concept of the file (\`concept:\` is its name). Group entities by business meaning.
3. Names are unique: concepts in the file, entities in the file, attributes in their entity.
4. References use the names written in this file, exactly.
5. Every entity has a primary key (\`primary_key: true\`, and \`nullable: false\` is implied). Mark personal data (\`personal_data: true\`) on anything that identifies a person.
6. A relationship reads "each from label to": \`to_cardinality\` is how many "to" one "from" has, \`from_cardinality\` how many "from" one "to" has. Example: Customer rents Rental: \`from: Customer\`, \`to: Rental\`, \`label: rents\`, \`from_cardinality: "1"\`, \`to_cardinality: "0..n"\`.
7. Write no foreign key attributes: the import copies the one side's primary key onto the many side of every relationship. A relationship from an entity to itself needs the role of its one end (\`from_role\` when \`from_cardinality\` is 1 or 0..1), for example \`from_role: referred_by\`: it becomes the copied key's name.
8. Write a definition for every concept and entity, and for attributes whose meaning is not obvious. A definition may use Markdown: paragraphs, **bold**, *italic*, lists and links.
9. Quote \`"1"\` and any value with \`:\` or \`#\` in it.

## Check before you answer

- [ ] The first key is \`infomapper: ${LDM_FORMAT}\`
- [ ] Every entity names a concept of the file; every relationship's ends name entities of the file
- [ ] No name twice; every entity has a primary key
- [ ] Only the stereotypes, types and cardinalities listed above
- [ ] No foreign keys written

## A small example

\`\`\`yaml
${exampleText.trimEnd()}
\`\`\`
`;
}

// ---- the JSON Schema ----

/** The schema of the format; with `stereotypes`, the workspace's codes as the stereotype's enum. */
export function ldmSchema(facts?: Pick<LdmFacts, "workspace" | "stereotypes">): Record<string, unknown> {
  const codes = facts?.stereotypes.map((s) => s.code) ?? [];
  const schema = codes.length
    ? LdmV1.extend({
        entities: z
          .array(
            LdmEntity.extend({
              stereotype: z
                .enum(codes as [string, ...string[]])
                .describe(`A stereotype's code of the workspace. Absent: ${codes[0]}. ${facts!.stereotypes.map((s) => `${s.code}: ${s.name}${s.definition ? ` (${s.definition})` : ""}`).join("; ")}`)
                .optional(),
            }),
          )
          .describe("The logical model's entities.")
          .optional(),
      })
    : LdmV1;
  const json = z.toJSONSchema(schema, { target: "draft-2020-12", io: "input" }) as Record<string, unknown>;
  const { $schema, ...rest } = json;
  return {
    $schema,
    $id: LDM_SCHEMA_ID,
    title: facts ? `InfoMapper logical model (${LDM_FORMAT}) for ${facts.workspace}` : `InfoMapper logical model (${LDM_FORMAT})`,
    description: "A logical model to import into InfoMapper (docs/formats/ldm-v1.md): concepts, entities with their attributes, relationships.",
    ...rest,
  };
}

export const ldmSchemaText = (facts?: Pick<LdmFacts, "workspace" | "stereotypes">): string => `${JSON.stringify(ldmSchema(facts), null, 2)}\n`;
