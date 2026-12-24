// The plan of an import (slice 62, L1 to L4, D-S3 to D-S12): what a read file (`read.ts`) becomes in this workspace,
// before anything is written. References resolved (an `_id` first, else the name, D-S3), the names the workspace already
// has renamed `_IMP`, `_IMP2` … (L1, also a name twice in a file with ids, D-S7), stereotypes matched (a code, a `model/v1`
// file's dictionary by name, a name), defaults (string, the first stereotype, a key not nullable, D-S12), calculations
// (D-S5), copies in the file and the key copies of every one-to-many relationship (L4, D-S6, D-S11, D-T9, D-T10), and the
// concepts' order for the canvas (L2). Errors stop the import, warnings go ahead (L3); all are listed at once. The browser
// plans for the review, the server again inside the write (D-T7). Pure.

import { keyFactsOf, nameKey } from "../model/checks";
import { judgeName, KIND_WORDS, problemsText, rulesByKind, type NamingRuleShape } from "../model/naming";
import type { Attribute, NamingRuleKind } from "../types";
import { namedList } from "../model/copies";
import type { RichTextPair } from "../model/rich-text";
import type { AttributeType, LogicalType } from "../types";
import type { LdmRead, Problem, ReadAttribute, ReadEntity } from "./read";
import { ldmRich } from "./rich";
import { cardinalityEnds, toleratedWarning } from "./tolerated";

/** What the plan needs of the workspace: its live names (logical entities only) and its stereotypes in their order. */
export interface LdmWorkspace {
  concepts: readonly string[];
  entities: readonly string[];
  /** In the list's order (`byStereotypeOrder`); the first is the default. */
  stereotypes: readonly { code: string; name: string }[];
  /** Slice 63 (N8): the workspace's naming rules; the review warns once per broken rule. */
  namingRules?: readonly NamingRuleShape[];
}

export interface PlannedConcept {
  key: string;
  name: string;
  /** The name in the file, when `_IMP` changed it. */
  renamedFrom: string | null;
  definition: RichTextPair;
}

export interface PlannedAttribute {
  key: string;
  name: string;
  alias: string | null;
  type: AttributeType;
  primaryKey: boolean;
  foreignKey: boolean;
  businessKey: boolean;
  personalData: boolean;
  nullable: boolean;
  definition: RichTextPair;
  /** The planned attribute it is a copy of (D-63): a copy in the file, or a key copy. */
  copyOf: string | null;
  calculated: { rule: string | null; inputs: string[] } | null;
  /** Added by the import (L4), not in the file. */
  added: boolean;
}

export interface PlannedEntity {
  key: string;
  concept: string;
  name: string;
  renamedFrom: string | null;
  alias: string | null;
  stereotype: string;
  definition: RichTextPair;
  /** In their final order: the file's, a key copy after the entity's keys. */
  attributes: PlannedAttribute[];
}

export interface PlannedRelationship {
  key: string;
  from: string;
  to: string;
  label: string | null;
  fromMin: 0 | 1;
  fromMax: "1" | "n";
  toMin: 0 | 1;
  toMax: "1" | "n";
  fromRole: string | null;
  toRole: string | null;
  description: string | null;
}

export interface KeyCopy {
  relationship: string;
  one: string;
  many: string;
  /** The one side's primary key attribute. */
  original: string;
  /** The copy: added by the import, or an attribute of the file that stands for it (D-S6). */
  attribute: string;
  name: string;
  existing: boolean;
  /** An attribute of the file that was no copy and became this key's copy (D-S6): the review names it (Łukasz, step 2). */
  converted: boolean;
}

export interface LdmPlan {
  errors: Problem[];
  warnings: Problem[];
  concepts: PlannedConcept[];
  entities: PlannedEntity[];
  relationships: PlannedRelationship[];
  keyCopies: KeyCopy[];
  /** Every name `_IMP` changed: a concept's or an entity's (L1, D-S7), an attribute's twice in its entity (D-S7), by path. */
  renames: { kind: "concept" | "entity" | "attribute"; from: string; to: string }[];
  /** Concept keys in the canvas's order (L2). */
  order: string[];
  counts: { concepts: number; entities: number; attributes: number; relationships: number; keyCopies: number };
}

export const PLAN_TEXTS = {
  noConcepts: "The file has no concepts. Every entity belongs to a concept, so the file needs at least one.",
  noName: (kind: string, n: number) => `${kind} ${n} has no name.`,
  twice: (kind: string, name: string) => `The ${kind} “${name}” is in the file twice. Give one another name (or give both an id).`,
  idTwice: (id: string) => `The id “${id}” is used twice in the file; an id names one object.`,
  idUnknown: (what: string, id: string) => `${what} names the id “${id}”, which no object of the file has.`,
  noConcept: (entity: string) => `The entity “${entity}” has no concept.`,
  unknownConcept: (entity: string, concept: string) => `The entity “${entity}” belongs to “${concept}”, which is not a concept in the file.`,
  ambiguous: (what: string, name: string, kind: string) => `${what} names “${name}”, and the file has two ${kind} of that name: name it by its id.`,
  unknownEnd: (rel: string, name: string) => `The relationship ${rel} names “${name}”, which is not an entity in the file.`,
  noEnd: (rel: string, end: string) => `The relationship ${rel} has no “${end}”.`,
  selfWithoutRole: (rel: string, entity: string) =>
    `The relationship ${rel} relates ${entity} to itself: give the role of its one end (for example from_role: referred_by), the copied key's name.`,
  stereotype: (raw: string, labels: string[], first: string) => `The stereotype “${raw}” is not in this workspace (${namedList(labels)}); ${labels.length === 1 ? "it becomes" : "they become"} ${first}.`,
  attributeNoName: (entity: string, n: number) => `${entity}: attribute ${n} has no name; it is skipped.`,
  attributeTwice: (path: string) => `${path} is in the file twice; the second is skipped.`,
  attributeTwiceKept: (path: string, to: string) => `${path} is in the file twice, both with ids: the second is imported as ${to}.`,
  noAttributes: (entity: string) => `${entity} has no attributes; its card will be empty.`,
  copyOutside: (path: string, of: string) => `${path} is a copy of ${of}, which is not in the file; it is imported as an attribute of its own.`,
  copyLoop: (path: string) => `${path} is a copy of a copy of itself; it is imported as an attribute of its own.`,
  copyFollows: (path: string, of: string) => `${path} is a copy of ${of}: it takes that one's type and personal data.`,
  calcOther: (path: string, input: string) => `The calculated ${path} reads ${input}, which is not an attribute of its own entity.`,
  calcSelf: (path: string) => `The calculated ${path} reads itself.`,
  calcCycle: (path: string) => `The calculation of ${path} reads its own result through other attributes (a cycle).`,
  manyToMany: (rels: string[]) => `Many to many, so no key is copied (${namedList(rels)}): an associative entity between them would carry both keys.`,
  noPrimaryKey: (rels: string[]) => `The one side has no primary key, so nothing is copied onto the many side (${namedList(rels)}).`,
  existingKey: (path: string, of: string, changes: boolean) =>
    `${path} stands for the copied key ${of}: it becomes its copy${changes ? ", and takes that one's type and personal data" : ""}.`,
  /** Slice 63 (N8, prototype 20's `NR.importWarnings`): one per kind and broken rule, with its count and three names. */
  namingRule: (n: number, kind: string, why: string, names: readonly string[]) =>
    `${n} ${kind} name${n === 1 ? "" : "s"}: ${why} (${names.slice(0, 3).join(", ")}${names.length > 3 ? ", …" : ""}). They are imported as written; Model checks then offer “Rename to …”.`,
  /** Slice 67 (D-S2): a file that says a primary key may be empty; one warning for all of them. */
  emptyKeys: (paths: string[]) => `A primary key can never be empty (${namedList(paths)}): “Can be empty” is off.`,
  lostText: (labels: string[]) => `Definitions with text Markdown does not keep, a tag or a heading level (${namedList(labels)}): check ${labels.length === 1 ? "it" : "them"} after the import.`,
} as const;

type Pos = { at: { line: number; column: number } | null };
const placed = (message: string, where: Pos["at"]): Problem => (where ? { message, line: where.line, column: where.column } : { message });

/** Names compared as the model checks compare them (`nameKey`), so "the same with other spaces or case" is the same (L1). */
const tidy = (s: string) => s.trim().replace(/\s+/g, " ");
const snake = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");

export function planLdm(read: LdmRead, ws: LdmWorkspace): LdmPlan {
  const errors: Problem[] = [...read.errors];
  const warnings: Problem[] = [...read.warnings];
  const error = (m: string, at: Pos["at"]) => errors.push(placed(m, at));
  const warn = (m: string, at: Pos["at"]) => warnings.push(placed(m, at));
  const empty: LdmPlan = { errors, warnings, concepts: [], entities: [], relationships: [], keyCopies: [], renames: [], order: [], counts: { concepts: 0, entities: 0, attributes: 0, relationships: 0, keyCopies: 0 } };
  if (read.errors.length && !read.concepts.length && !read.entities.length) return empty;

  // ---- ids: unique in the file (D-S3) ----
  const ids = new Set<string>();
  const seeId = (id: string | null, at: Pos["at"]) => {
    if (id === null) return;
    if (ids.has(id)) error(PLAN_TEXTS.idTwice(id), at);
    ids.add(id);
  };
  for (const c of read.concepts) seeId(c.id, c.at);
  for (const e of read.entities) {
    seeId(e.id, e.at);
    for (const a of e.attributes) seeId(a.id, a.at);
  }
  for (const r of read.relationships) seeId(r.id, r.at);

  // ---- names: in the file, then against the workspace (L1, D-S7) ----
  const renames: LdmPlan["renames"] = [];
  const renamer = (taken: readonly string[]) => {
    const used = new Set(taken.map(nameKey));
    return (name: string): string => {
      if (!used.has(nameKey(name))) {
        used.add(nameKey(name));
        return name;
      }
      let n = 1;
      let next = `${name}_IMP`;
      while (used.has(nameKey(next))) next = `${name}_IMP${++n}`;
      used.add(nameKey(next));
      return next;
    };
  };

  /** One kind's objects with names: the unnamed and the twice-named (an error unless both have ids) left out. */
  function named<T extends { name: string; id: string | null; at: Pos["at"]; index: number }>(list: readonly T[], kind: "concept" | "entity", label: string) {
    const kept: T[] = [];
    const byName = new Map<string, T[]>();
    for (const x of list) {
      if (!x.name) {
        error(PLAN_TEXTS.noName(label, x.index + 1), x.at);
        continue;
      }
      const k = nameKey(x.name);
      const same = byName.get(k) ?? [];
      if (same.length && (x.id === null || same.some((s) => s.id === null))) {
        error(PLAN_TEXTS.twice(kind, x.name), x.at);
        continue;
      }
      same.push(x);
      byName.set(k, same);
      kept.push(x);
    }
    return { kept, byName };
  }

  const concepts = named(read.concepts, "concept", "Concept");
  if (!read.concepts.length && !read.errors.length) error(PLAN_TEXTS.noConcepts, null);
  const conceptRename = renamer(ws.concepts);
  const plannedConcepts: PlannedConcept[] = [];
  const conceptKey = new Map<object, string>();
  const conceptById = new Map<string, string>();
  concepts.kept.forEach((c, i) => {
    const key = `c${i}`;
    const name = conceptRename(tidy(c.name));
    if (name !== tidy(c.name)) renames.push({ kind: "concept", from: tidy(c.name), to: name });
    conceptKey.set(c, key);
    if (c.id !== null) conceptById.set(c.id, key);
    plannedConcepts.push({ key, name, renamedFrom: name === tidy(c.name) ? null : tidy(c.name), definition: rich(c.definition, c.name) });
  });

  // ---- entities: concept, stereotype, attributes ----
  const entities = named(read.entities, "entity", "Entity");
  const entityRename = renamer(ws.entities);
  const firstStereotype = ws.stereotypes[0];
  const stereotypeByCode = new Map(ws.stereotypes.map((s) => [s.code.toLowerCase(), s.code]));
  const stereotypeByName = new Map(ws.stereotypes.map((s) => [nameKey(s.name), s.code]));
  const dictionaryName = new Map(read.dictionary.map((d) => [d.code, d.name]));
  /** Primary keys the file says may be empty (slice 67, D-S2). */
  const emptyKeys: string[] = [];
  const badStereotypes = new Map<string, { labels: string[]; at: Pos["at"] }>();
  let stereotypeNames = 0;
  const stereotypeOf = (raw: string | null, entity: ReadEntity): string => {
    if (raw === null) return firstStereotype?.code ?? "object";
    const byCode = stereotypeByCode.get(raw.toLowerCase());
    if (byCode) return byCode;
    const viaDictionary = dictionaryName.get(raw);
    if (viaDictionary !== undefined && stereotypeByName.has(nameKey(viaDictionary))) return stereotypeByName.get(nameKey(viaDictionary))!;
    const byName = stereotypeByName.get(nameKey(raw));
    if (byName) {
      stereotypeNames++;
      return byName;
    }
    const b = badStereotypes.get(raw) ?? { labels: [], at: entity.at };
    b.labels.push(entity.name);
    badStereotypes.set(raw, b);
    return firstStereotype?.code ?? "object";
  };

  const plannedEntities: PlannedEntity[] = [];
  const entityKey = new Map<ReadEntity, string>();
  const entityById = new Map<string, string>();
  const byEntityKey = new Map<string, PlannedEntity>();
  const attributeOf = new Map<string, { entity: PlannedEntity; read: ReadAttribute }>();
  const attributeById = new Map<string, string>();
  const lost: string[] = [];

  function rich(md: string | null, label: string): RichTextPair {
    const r = ldmRich(md);
    if (r.lostText) lost.push(label);
    return { html: r.html, text: r.text };
  }

  entities.kept.forEach((e, i) => {
    // its concept: by id, else by name (an error when two concepts share it)
    let concept: string | undefined;
    if (e.conceptId !== null) {
      concept = conceptById.get(e.conceptId);
      if (!concept) return error(PLAN_TEXTS.idUnknown(`The entity “${e.name}”`, e.conceptId), e.at);
    } else if (e.concept === null) return error(PLAN_TEXTS.noConcept(e.name), e.at);
    else {
      const same = concepts.byName.get(nameKey(e.concept)) ?? [];
      if (!same.length) return error(PLAN_TEXTS.unknownConcept(e.name, e.concept), e.at);
      if (same.length > 1) return error(PLAN_TEXTS.ambiguous(`The entity “${e.name}”`, e.concept, "concepts"), e.at);
      concept = conceptKey.get(same[0]!)!;
    }
    const key = `e${i}`;
    const name = entityRename(tidy(e.name));
    if (name !== tidy(e.name)) renames.push({ kind: "entity", from: tidy(e.name), to: name });
    const planned: PlannedEntity = {
      key,
      concept,
      name,
      renamedFrom: name === tidy(e.name) ? null : tidy(e.name),
      alias: e.alias,
      stereotype: stereotypeOf(e.stereotype, e),
      definition: rich(e.definition, e.name),
      attributes: [],
    };
    // a name twice in an entity: the second skipped (L3), or kept as `_IMP` when both have ids (D-S7's rule)
    const seen = new Map<string, ReadAttribute>();
    const attributeRename = renamer([]);
    e.attributes.forEach((a, j) => {
      if (!a.name) return warn(PLAN_TEXTS.attributeNoName(e.name, j + 1), a.at);
      const k = nameKey(a.name);
      const before = seen.get(k);
      if (before && (a.id === null || before.id === null)) return warn(PLAN_TEXTS.attributeTwice(`${e.name}.${a.name}`), a.at);
      seen.set(k, a);
      const aname = attributeRename(a.name);
      if (aname !== a.name) {
        warn(PLAN_TEXTS.attributeTwiceKept(`${e.name}.${a.name}`, aname), a.at);
        renames.push({ kind: "attribute", from: `${name}.${a.name}`, to: `${name}.${aname}` });
      }
      const akey = `${key}.a${j}`;
      const type: AttributeType = a.type
        ? { data_type: a.type.type, custom_type: a.type.customType, type_length: a.type.length, type_precision: a.type.precision, type_scale: a.type.scale }
        : { data_type: "string" as LogicalType, custom_type: null, type_length: null, type_precision: null, type_scale: null };
      planned.attributes.push({
        key: akey,
        name: aname,
        alias: a.alias,
        type,
        primaryKey: a.primaryKey,
        foreignKey: a.foreignKey,
        businessKey: a.businessKey,
        personalData: a.personalData,
        // slice 67 (D-S2): a primary key is never empty, whatever the file says
        nullable: a.primaryKey ? false : (a.nullable ?? true),
        definition: rich(a.definition, `${e.name}.${a.name}`),
        copyOf: null,
        calculated: null,
        added: false,
      });
      if (a.primaryKey && a.nullable) emptyKeys.push(`${name}.${aname}`);
      attributeOf.set(akey, { entity: planned, read: a });
      if (a.id !== null) attributeById.set(a.id, akey);
    });
    if (!planned.attributes.length) warn(PLAN_TEXTS.noAttributes(e.name), e.at);
    entityKey.set(e, key);
    if (e.id !== null) entityById.set(e.id, key);
    byEntityKey.set(key, planned);
    plannedEntities.push(planned);
  });
  if (emptyKeys.length) warnings.push({ message: PLAN_TEXTS.emptyKeys(emptyKeys) });
  for (const [raw, b] of badStereotypes) warn(PLAN_TEXTS.stereotype(raw, b.labels, firstStereotype?.name ?? "Object"), b.at);
  if (stereotypeNames) warnings.push({ message: toleratedWarning("stereotype_name", stereotypeNames) });

  // an attribute by `Entity.attribute`: the entity's name is the longest prefix that names an entity of the file
  const entitiesByName = entities.byName;
  const attributeByPath = (path: string): string | null => {
    for (let i = path.lastIndexOf("."); i > 0; i = path.lastIndexOf(".", i - 1)) {
      const same = entitiesByName.get(nameKey(path.slice(0, i))) ?? [];
      if (same.length !== 1) continue;
      const key = entityKey.get(same[0]!);
      const planned = key ? byEntityKey.get(key) : undefined;
      const attribute = planned?.attributes.find((a) => nameKey(a.name) === nameKey(path.slice(i + 1)));
      if (attribute) return attribute.key;
    }
    return null;
  };
  const pathOf = (akey: string) => {
    const { entity } = attributeOf.get(akey)!;
    return `${entity.name}.${entity.attributes.find((a) => a.key === akey)!.name}`;
  };

  // ---- copies in the file (a model/v1 export's): a copy of the new original, its type and personal data followed ----
  for (const [akey, { entity, read: a }] of attributeOf) {
    if (a.copyOf === null && a.copyOfId === null) continue;
    const original = a.copyOfId !== null && !a.copyOfDeleted ? attributeById.get(a.copyOfId) ?? null : a.copyOf !== null && !a.copyOfDeleted ? attributeByPath(a.copyOf) : null;
    const planned = entity.attributes.find((x) => x.key === akey)!;
    if (!original || original === akey) warn(PLAN_TEXTS.copyOutside(pathOf(akey), a.copyOf ?? a.copyOfId ?? "?"), a.at);
    else planned.copyOf = original;
  }
  // follow each copy's chain to its first original; a loop leaves the copies as attributes of their own
  const rootOf = (akey: string): string | null => {
    const seen = new Set<string>();
    let at = akey;
    for (;;) {
      if (seen.has(at)) return null;
      seen.add(at);
      const next = attributeOf.get(at)!.entity.attributes.find((x) => x.key === at)!.copyOf;
      if (!next) return at;
      at = next;
    }
  };
  for (const [akey, { entity, read: a }] of attributeOf) {
    const planned = entity.attributes.find((x) => x.key === akey)!;
    if (!planned.copyOf) continue;
    const root = rootOf(akey);
    if (!root) {
      warn(PLAN_TEXTS.copyLoop(pathOf(akey)), a.at);
      planned.copyOf = null;
      continue;
    }
    const original = attributeOf.get(root)!.entity.attributes.find((x) => x.key === root)!;
    if (!sameType(planned.type, original.type) || planned.personalData !== original.personalData) warn(PLAN_TEXTS.copyFollows(pathOf(akey), pathOf(planned.copyOf)), a.at);
    planned.type = { ...original.type };
    planned.personalData = original.personalData;
  }

  // ---- calculations (D-S5): inputs of the same entity, no cycle ----
  for (const [akey, { entity, read: a }] of attributeOf) {
    if (!a.calculated) continue;
    const planned = entity.attributes.find((x) => x.key === akey)!;
    const inputs: string[] = [];
    for (const input of a.calculated.inputs) {
      const ref = input.id !== null ? attributeById.get(input.id) ?? null : input.name !== null ? (input.name.includes(".") ? attributeByPath(input.name) : entity.attributes.find((x) => nameKey(x.name) === nameKey(input.name!))?.key ?? null) : null;
      if (!ref || attributeOf.get(ref)!.entity !== entity) {
        error(PLAN_TEXTS.calcOther(pathOf(akey), input.name ?? input.id ?? "?"), a.at);
        continue;
      }
      if (ref === akey) {
        error(PLAN_TEXTS.calcSelf(pathOf(akey)), a.at);
        continue;
      }
      if (!inputs.includes(ref)) inputs.push(ref);
    }
    planned.calculated = { rule: a.calculated.rule, inputs };
  }
  for (const e of plannedEntities) {
    const reads = new Map(e.attributes.filter((a) => a.calculated).map((a) => [a.key, a.calculated!.inputs]));
    const reaches = (from: string, target: string, seen = new Set<string>()): boolean => {
      for (const next of reads.get(from) ?? []) {
        if (next === target) return true;
        if (!seen.has(next)) {
          seen.add(next);
          if (reaches(next, target, seen)) return true;
        }
      }
      return false;
    };
    for (const [k] of reads) if (reaches(k, k)) error(PLAN_TEXTS.calcCycle(pathOf(k)), attributeOf.get(k)!.read.at);
  }

  // ---- relationships ----
  const relationships: PlannedRelationship[] = [];
  const endOf = (rel: string, id: string | null, name: string | null, end: "from" | "to", at: Pos["at"]): string | null => {
    if (id !== null) {
      const k = entityById.get(id);
      if (!k) error(PLAN_TEXTS.idUnknown(`The relationship ${rel}`, id), at);
      return k ?? null;
    }
    if (name === null) {
      error(PLAN_TEXTS.noEnd(rel, end), at);
      return null;
    }
    const same = entitiesByName.get(nameKey(name)) ?? [];
    if (!same.length) error(PLAN_TEXTS.unknownEnd(rel, name), at);
    else if (same.length > 1) error(PLAN_TEXTS.ambiguous(`The relationship ${rel}`, name, "entities"), at);
    else return entityKey.get(same[0]!) ?? null;
    return null;
  };
  const relRead = new Map<string, LdmRead["relationships"][number]>();
  read.relationships.forEach((r, i) => {
    const label = `${r.from ?? "?"} → ${r.to ?? "?"}`;
    const from = endOf(label, r.fromId, r.from, "from", r.at);
    const to = endOf(label, r.toId, r.to, "to", r.at);
    if (!from || !to) return;
    let fromRole = r.fromRole;
    let toRole = r.toRole;
    // without both cardinalities (the reader's error) only a relationship to itself is checked further: it needs a role
    if (!r.fromCardinality || !r.toCardinality) {
      if (from === to && !fromRole && !toRole && !r.role) error(PLAN_TEXTS.selfWithoutRole(label, byEntityKey.get(from)!.name), r.at);
      return;
    }
    const f = cardinalityEnds(r.fromCardinality);
    const t = cardinalityEnds(r.toCardinality);
    // the one end: the from end when its max is 1 (also of a 1:1), else the to end when its max is 1, else none (M:N)
    const oneEnd = f.max === "1" ? "from" : t.max === "1" ? "to" : null;
    // the draft `role` is the one end's role (D-T10)
    if (r.role !== null) {
      if (oneEnd === "to") toRole ??= r.role;
      else fromRole ??= r.role;
    }
    if (from === to && oneEnd && !(oneEnd === "from" ? fromRole : toRole)) return error(PLAN_TEXTS.selfWithoutRole(label, byEntityKey.get(from)!.name), r.at);
    const key = `r${i}`;
    relRead.set(key, r);
    relationships.push({ key, from, to, label: r.label, fromMin: f.min, fromMax: f.max, toMin: t.min, toMax: t.max, fromRole, toRole, description: r.description });
  });

  // ---- the key copies (L4): the one side's primary key on the many side ----
  const keyCopies: KeyCopy[] = [];
  const claimed = new Set<string>();
  const manyToMany: { label: string; at: Pos["at"] }[] = [];
  const noKey: { label: string; at: Pos["at"] }[] = [];
  for (const r of relationships) {
    const one = r.fromMax === "1" ? r.from : r.toMax === "1" ? r.to : null;
    const relLabel = `${byEntityKey.get(r.from)!.name} ${r.label || "–"} ${byEntityKey.get(r.to)!.name}`;
    if (!one) {
      manyToMany.push({ label: relLabel, at: relRead.get(r.key)!.at });
      continue;
    }
    const many = one === r.from ? r.to : r.from;
    const oneEntity = byEntityKey.get(one)!;
    const manyEntity = byEntityKey.get(many)!;
    const keys = oneEntity.attributes.filter((a) => a.primaryKey);
    if (!keys.length) {
      noKey.push({ label: `${relLabel}: ${oneEntity.name} onto ${manyEntity.name}`, at: relRead.get(r.key)!.at });
      continue;
    }
    const oneMin = one === r.from ? r.fromMin : r.toMin;
    const role = one === r.from ? r.fromRole : r.toRole;
    const self = one === many;
    for (const pk of keys) {
      const wanted = self ? (keys.length === 1 ? snake(role!) : `${snake(role!)}_${pk.name}`) : pk.name;
      // a copy of it already in the file, or a hand-written foreign key of its name, stands for it (D-S6); the many
      // side's own primary key only when it is part of a composite key (an identifying relationship), so a key named
      // `id` on both sides stays each side's own
      const ownKeys = manyEntity.attributes.filter((a) => a.primaryKey).length;
      const existing =
        manyEntity.attributes.find((a) => !claimed.has(a.key) && a.copyOf === pk.key) ??
        manyEntity.attributes.find(
          (a) => !claimed.has(a.key) && !a.added && a.copyOf === null && a.key !== pk.key && (!a.primaryKey || ownKeys > 1) && nameKey(a.name) === nameKey(wanted),
        );
      if (existing) {
        claimed.add(existing.key);
        const converted = existing.copyOf === null;
        if (converted) {
          // always named in the review, also when nothing of its type changes (Łukasz, step 2)
          warn(PLAN_TEXTS.existingKey(`${manyEntity.name}.${existing.name}`, `${oneEntity.name}.${pk.name}`, !sameType(existing.type, pk.type) || existing.personalData !== pk.personalData), attributeOf.get(existing.key)?.read.at ?? null);
          existing.copyOf = pk.key;
          existing.foreignKey = true;
          existing.type = { ...pk.type };
          existing.personalData = pk.personalData;
        }
        keyCopies.push({ relationship: r.key, one, many, original: pk.key, attribute: existing.key, name: existing.name, existing: true, converted });
        continue;
      }
      // a new copy: the key's name, else {entity}_{key}, then _2, _3 (D-T9), after the entity's keys
      const taken = new Set(manyEntity.attributes.map((a) => nameKey(a.name)));
      let name = taken.has(nameKey(wanted)) && !self ? `${snake(oneEntity.name)}_${pk.name}` : wanted;
      const base = name;
      for (let n = 2; taken.has(nameKey(name)); n++) name = `${base}_${n}`;
      const copy: PlannedAttribute = {
        key: `${many}.k${keyCopies.length}`,
        name,
        alias: pk.alias,
        type: { ...pk.type },
        primaryKey: false,
        foreignKey: true,
        businessKey: false,
        personalData: pk.personalData,
        nullable: oneMin === 0,
        definition: pk.definition,
        copyOf: pk.key,
        calculated: null,
        added: true,
      };
      const lastKey = manyEntity.attributes.reduce((last, a, i) => (a.primaryKey || a.foreignKey ? i : last), -1);
      manyEntity.attributes.splice(lastKey + 1, 0, copy);
      claimed.add(copy.key);
      keyCopies.push({ relationship: r.key, one, many, original: pk.key, attribute: copy.key, name, existing: false, converted: false });
    }
  }
  if (manyToMany.length) warn(PLAN_TEXTS.manyToMany(manyToMany.map((m) => m.label)), manyToMany[0]!.at);
  if (noKey.length) warn(PLAN_TEXTS.noPrimaryKey(noKey.map((m) => m.label)), noKey[0]!.at);
  if (lost.length) warn(PLAN_TEXTS.lostText(lost), null);
  for (const message of namingWarnings(ws.namingRules, plannedConcepts, plannedEntities, relationships)) warnings.push({ message });

  const attributes = plannedEntities.reduce((n, e) => n + e.attributes.filter((a) => !a.added).length, 0);
  return {
    errors,
    warnings,
    concepts: plannedConcepts,
    entities: plannedEntities,
    relationships,
    keyCopies,
    renames,
    order: conceptOrder(plannedConcepts.map((c) => c.key), plannedEntities, relationships),
    counts: { concepts: plannedConcepts.length, entities: plannedEntities.length, attributes, relationships: relationships.length, keyCopies: keyCopies.filter((k) => !k.existing).length },
  };
}

const sameType = (a: AttributeType, b: AttributeType) =>
  a.data_type === b.data_type && a.custom_type === b.custom_type && a.type_length === b.type_length && a.type_precision === b.type_precision && a.type_scale === b.type_scale;

/**
 * L2: the concepts' order on the canvas, related frames side by side. The cost of an order is the number of frames each
 * relationship between two concepts passes; up to 7 concepts every order is tried (ties keep the file's order), beyond
 * that the most related concept first, then always the one most related to those already placed.
 */
export function conceptOrder(concepts: readonly string[], entities: readonly Pick<PlannedEntity, "key" | "concept">[], relationships: readonly Pick<PlannedRelationship, "from" | "to">[]): string[] {
  const n = concepts.length;
  const ix = new Map(concepts.map((c, i) => [c, i]));
  const conceptOf = new Map(entities.map((e) => [e.key, ix.get(e.concept)!]));
  const w = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (const r of relationships) {
    const a = conceptOf.get(r.from);
    const b = conceptOf.get(r.to);
    if (a === undefined || b === undefined || a === b) continue;
    w[a]![b]!++;
    w[b]![a]!++;
  }
  if (n <= 7) {
    const cost = (perm: number[]) => {
      let s = 0;
      for (let i = 0; i < perm.length; i++) for (let j = i + 2; j < perm.length; j++) s += w[perm[i]!]![perm[j]!]! * (j - i - 1);
      return s;
    };
    let best: number[] = concepts.map((_, i) => i);
    let bestCost = cost(best);
    const used = new Array<boolean>(n).fill(false);
    const cur: number[] = [];
    const go = () => {
      if (cur.length === n) {
        const c = cost(cur);
        if (c < bestCost) {
          bestCost = c;
          best = cur.slice();
        }
        return;
      }
      for (let i = 0; i < n; i++)
        if (!used[i]) {
          used[i] = true;
          cur.push(i);
          go();
          cur.pop();
          used[i] = false;
        }
    };
    go();
    return best.map((i) => concepts[i]!);
  }
  const deg = (i: number) => w[i]!.reduce((a, b) => a + b, 0);
  const left = concepts.map((_, i) => i);
  const out: number[] = [];
  while (left.length) {
    const score = (i: number) => out.reduce((s, o) => s + w[o]![i]!, 0);
    const next = left.reduce((b, i) => ((out.length ? score(i) > score(b) : deg(i) > deg(b)) ? i : b), left[0]!);
    out.push(next);
    left.splice(left.indexOf(next), 1);
  }
  return out.map((i) => concepts[i]!);
}

/**
 * The review's naming warnings (slice 63, N8, D-T6): the file's names as written (before `_IMP`) judged by the
 * workspace's rules, as the model checks judge them after the import: concepts, entities, attributes (the key suffixes
 * from the file's keys; a foreign key or a copy by style and length only) and relationship labels. One warning per kind
 * and broken rule, in that order. Nothing is renamed.
 */
export function namingWarnings(
  rules: readonly NamingRuleShape[] | undefined,
  concepts: readonly PlannedConcept[],
  entities: readonly PlannedEntity[],
  relationships: readonly PlannedRelationship[],
): string[] {
  const byKind = rulesByKind(rules);
  if (!byKind.size) return [];
  const found = new Map<string, { kind: NamingRuleKind; why: string; names: string[] }>();
  const see = (kind: NamingRuleKind, name: string, keys?: ReturnType<typeof keyFactsOf>) => {
    const j = judgeName(byKind.get(kind), name, keys);
    if (!j) return;
    const why = problemsText(j.problems);
    const at = `${kind}|${why}`;
    (found.get(at) ?? found.set(at, { kind, why, names: [] }).get(at)!).names.push(name);
  };
  for (const c of concepts) see("concept", c.renamedFrom ?? c.name);
  for (const e of entities) see("entity", e.renamedFrom ?? e.name);
  for (const e of entities) {
    const own = e.attributes.filter((a) => !a.added);
    const primaryKeys = own.filter((a) => a.primaryKey).length;
    for (const a of own) {
      const facts = { is_primary_key: a.primaryKey, is_business_key: a.businessKey, is_foreign_key: a.foreignKey, copied_from_attribute_id: a.copyOf } as Attribute;
      see("attribute", a.name, keyFactsOf(facts, true, primaryKeys));
    }
  }
  for (const r of relationships) if (r.label?.trim()) see("relationship", r.label.trim());
  return [...found.values()].map((f) => PLAN_TEXTS.namingRule(f.names.length, KIND_WORDS[f.kind], f.why, f.names));
}

