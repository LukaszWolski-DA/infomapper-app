// Model checks (slice 20, PRD items 1–6; prototype `modelChecks`, `chkIndex`): what the model itself says that is
// probably wrong, read from the model as it stands. Read only: nothing is stored, dismissed or changed by a check.
//
// InfoMapper's groups are here (copies and keys, names, calculations); a module adds its own groups through the
// composition root (`ModuleChecks`, `src/compose/checks.ts`), and this file never names a module. A group is High or
// Normal; groups are shown High first, InfoMapper's before the modules' within a severity, each in its fixed order.
//
// Levels (step 1, answer 6): duplicate names, calculated and mapped, and lost originals at both levels; keys copied the
// wrong way, keys copied without a relationship and relationships without a copied key at the logical level only (a
// fact's keys are InfoCube's hints).
//
// A copy's key (answer 5): a copy of a copy is read at the end of its chain, the first attribute that is not a copy;
// a lost link on the way gives no key (that copy is a "lost" line). A foreign key on a relationship's many side whose
// name is the one side's primary key's (`nameKey`) also counts as its copy for "no copied key" (answer 1).
//
// Marks apart from texts (Łukasz, step 2's second round): a rule gives items, each with what it opens, the panels that
// list it, the marks it puts on cards and the entities it names, and a `text()` that builds its name and detail only
// when the item is shown (the home's section, the panels, a card's title). After a write a page needs only the marks
// and the counts (`checkIndex`); the lines are built where they are shown (`lineOf`).
//
// Slice 66 (D-112): keys loaded from the wrong table, types that do not fit, rules that cannot run (High), optional keys
// against their relationship and direct mappings that keep a rule (Normal). What is only missing is no check: it is the
// list "Not finished yet" (`unfinished.ts`), which no canvas page computes.
//
// The rules read the requirement index's lookup (its live attributes, per entity in the model's order, its mappings,
// feeds and calculations) and build no map of their own beyond the entities'.

import type { Uuid } from "../ids";
import type { Attribute, CanvasItem, Entity, Mapping, MappingStatus, NamingRuleKind, Relationship, SourceColumn, WorkspaceModel } from "../types";
import { classificationIndex } from "./classifications";
import { keysOfCopy } from "./copies";
import { nameJudge, nameLineDetail, rulesByKind, type KeyFacts } from "./naming";
import { cutLine } from "./plain-text";
import type { ModelLookup } from "./requirements";
import { ruleProblem, type RuleProblem } from "./rule-text";
import { formatAttributeType, formatColumnType, mappingTypeConflict, typeFits } from "./type-check";

// ---- the shapes the pages read ----

/** What a check line opens or a panel lists it under. `map`: a mapping (slice 66); `ext`: a module's object (a dimensional mapping). */
export type CheckRef = { t: "entity"; id: Uuid } | { t: "attribute"; id: Uuid } | { t: "relationship"; id: Uuid } | { t: "map"; id: Uuid } | { t: "ext"; kind: string; id: Uuid };
/** A card mark: an entity's header or an attribute's row. */
export type CheckMark = { t: "entity"; id: Uuid } | { t: "attribute"; id: Uuid };

/** A kind of name «Rename to …» renames (slice 63, D-T2). */
export type NameTarget = "concept" | "entity" | "attribute" | "relationship";
/**
 * A line's button (slice 63): a rename to the proposed name, or the BK line's «Mark as business key» (D-S3 b). The row's
 * version is the one the check read, sent as the write's expected version.
 */
export type CheckFix = { t: "rename"; target: NameTarget; id: Uuid; version: number; to: string } | { t: "businessKey"; id: Uuid; version: number };

/** A line's words: the prototype's `n` and `m`. */
export interface CheckText {
  name: string;
  detail: string;
}

/** What a rule finds: references only; its words are built by `text()` when it is shown. */
export interface CheckItem {
  /** What a click opens (the prototype's `go`). */
  go: CheckRef;
  /** The panels that list it (the prototype's `refs`). */
  panels: readonly CheckRef[];
  /** The marks it puts on cards. */
  marks: readonly CheckMark[];
  /** The entities it names: the canvas's count and the home's choice of canvas, the first one first. */
  entities: readonly Uuid[];
  /** A fact's hint (a module's): its fact; the fact's panel counts it and lists it in its own section. */
  hintOf?: Uuid;
  /**
   * Slice 63: what the line's button does for those who may edit («Rename to …», «Mark as business key»), read only
   * where the line is shown (D-S11 a: a proposal is computed there); undefined when the line has none.
   */
  fix?: () => CheckFix | undefined;
  /** Its name and detail, built when it is shown. */
  text: () => CheckText;
}

/** An item with its words and its button, where it is shown. */
export type CheckLine = Omit<CheckItem, "text" | "fix"> & CheckText & { fix?: CheckFix };
export const lineOf = (item: CheckItem): CheckLine => {
  const { text, fix, ...rest } = item;
  const button = fix?.();
  return { ...rest, ...text(), ...(button ? { fix: button } : {}) };
};

export interface CheckGroup {
  id: string;
  title: string;
  /** The panel group's label ("wrong way"). */
  short: string;
  /** The sentence under the title on the project home. */
  hint: string;
  high: boolean;
  /** A module's groups carry its tag ("InfoCube"); InfoMapper's have none. */
  module?: string;
  items: CheckItem[];
}

/** What a module adds (the extension point): its groups, and its words for the home's sentences. */
export interface ModuleChecks {
  /** Joined to "names, calculations, copied keys" ("InfoCube"). */
  topic: string;
  /** Joined to the empty text's "Names, keys, types, rules and calculations agree" ("so do facts and their feeds"). */
  allWell: string;
  groups: CheckGroup[];
  /**
   * Slice 63 (D-T3): the naming rule kind of a module's entity (InfoCube: `fact`, `dimension`); null or absent for an
   * entity it does not know. InfoMapper's naming group asks it for every entity that is not logical.
   */
  namingKindOf?: (entityId: Uuid) => NamingRuleKind | null;
}

export type CheckModel = Pick<
  WorkspaceModel,
  | "entities"
  | "attributes"
  | "relationships"
  | "attributeInputs"
  | "lostOriginals"
  | "concepts"
  | "sourceTables"
  | "classifications"
  | "classificationLinks"
  | "namingRules"
  // slice 66: the declared foreign keys of the source
  | "sourceRelationships"
  | "sourceRelationshipColumns"
>;

export interface CheckInput {
  model: CheckModel;
  /** The requirement index's lookup (`RequirementIndex.lookup`): attributes, mappings, feeds, calculations, coverage. */
  lookup: ModelLookup;
  /** The entities in scope (the project home); null: the whole model (a canvas, the panels). */
  scope: ReadonlySet<Uuid> | null;
}

export interface ModelChecks {
  /** Groups with items only, High first. */
  groups: CheckGroup[];
  /** Items in all groups. */
  count: number;
  high: boolean;
  /** The modules' topics and empty-text parts, for the home's sentences. */
  topics: string[];
  allWell: string[];
}

// ---- texts (approved in step 1) ----

const MAPPING_STATUS_WORD: Record<MappingStatus, string> = { draft: "Draft", review: "In review", approved: "Approved" };
/** A name with its article: "an Order", "a Customer". */
const an = (name: string) => `${/^[aeiou]/i.test(name) ? "an" : "a"} ${name}`;

export const CHECK_TEXTS = {
  title: "Model checks",
  wrong: {
    title: "Keys copied the wrong way",
    short: "wrong way",
    hint: "A foreign key belongs on the many side of its relationship. Copy the key of the one side instead.",
  },
  dup: {
    title: "Duplicate attribute names",
    short: "duplicate name",
    hint: "Two attributes of one entity share a name, ignoring case and extra spaces. Rename or delete one.",
  },
  calc: {
    title: "Calculated and mapped",
    short: "calculated and mapped",
    hint: "A calculated attribute takes its value from its inputs. Keep the calculation or the mapping, or say in the rule why both.",
  },
  lost: {
    title: "Copies whose original was deleted",
    short: "original deleted",
    hint: "The copy keeps its type, but nothing updates it any more. Stop following, or undo the delete.",
  },
  norel: {
    title: "Keys copied without a relationship",
    short: "no relationship",
    hint: "A copied key stands for a relationship. Relate the two entities, or delete the copy.",
  },
  nokey: {
    title: "Relationships without a copied key",
    short: "no copied key",
    hint: "The many side should hold a copy of the one side's primary key. Copy it, or check the cardinality.",
  },
  // slice 66 (words approved in step 1)
  keysrc: {
    title: "Keys loaded from the wrong table",
    short: "wrong table",
    hint: "The column belongs to another table's key, so the values do not match the entity they should point to.",
  },
  types: {
    title: "Types that do not fit",
    short: "type does not fit",
    hint: "The column's type does not fit the attribute's. Change the attribute's type or write a rule that converts.",
  },
  badrule: {
    title: "Rules that cannot run",
    short: "rule mistake",
    hint: "The rule's SQL has a mistake. Correct it before anyone builds from it.",
  },
  optkey: {
    title: "Optional keys against their relationship",
    short: "optional key",
    hint: "“Can be empty” on the key and the minimum on the relationship say different things.",
  },
  dirrule: {
    title: "Direct mappings that keep a rule",
    short: "unused rule",
    hint: "A direct mapping copies the value, so its rule is never used. Remove the rule, or switch the mapping to Transformation.",
  },
  // slice 63 (N2, N5; the prototype's words)
  bk: {
    title: "Business keys in the source, not in the model",
    short: "business key",
    hint: "The source marks the column as a business key (BK). Mark the attribute as a business key, or check the mapping.",
  },
  names: {
    title: "Names that break the naming rules",
    short: "naming rule",
    hint: "The workspace's naming rules are in Metadata conventions. Rename with “Rename to …” (one undo step), or change the rule.",
  },
  /** The home's sentence, with the modules' topics ("and InfoCube"). */
  intro: (topics: readonly string[]) =>
    `What the model itself says, for the entities on this project's canvases: names, naming rules, business keys, copied keys, where keys are loaded from, types, rules, calculations${topics.map((t) => ` and ${t}`).join("")}. Computed when this page opens; nothing is stored or changed.`,
  /** The home's text with no line. */
  allWell: (parts: readonly string[]) => `Names, keys, types, rules and calculations agree${parts.map((p) => `, and ${p}`).join("")}. Nothing to look at.`,
  /** The home's stats link. */
  stat: (n: number) => `${n} model check${n === 1 ? "" : "s"}`,
  statTitle: "Go to Model checks",
  status: "Model checks",
  statusTitle: "Show the model checks for the cards on this canvas",
  canvasHint: "For the cards on this canvas. Click one to select it.",
  showAll: (n: number) => `Show all ${n}`,
  showFirst: "Show the first 20",
  high: "High",
  normal: "Normal",
  hints: (n: number) => `${n === 1 ? "1 hint" : `${n} hints`} in the Fact section below.`,
  // the details
  copyOneSide: (key: string, one: string, verb: string | null) => `copy of ${key}, but ${one} is the one side of “${verb || "the relationship"}”`,
  sameName: (n: number) => `${n} attributes, one name`,
  calculatedToo: (inputs: number, n: number, dimensional: boolean) => `calculated from ${inputs}, also ${n} ${dimensional ? "feed" : "mapping"}${n === 1 ? "" : "s"}`,
  copyDeleted: (original: string) => `copy of ${original}, which was deleted`,
  notRelated: (key: string, entity: string, other: string) => `copy of ${key}; ${entity} and ${other} are not related`,
  noCopy: (many: string, keys: readonly string[]) => `${many} has no copy of ${keys.join(", ")}`,
  bkInSource: (column: string) => `mapped from ${column}, a business key in the source (BK), but not a business key here`,
  // slice 66
  wrongTable: (column: string, targets: readonly string[], one: string, tables: readonly string[]) => `reads ${column}, a foreign key to ${targets.join(", ")}; ${one} is loaded from ${tables.join(", ")}`,
  foreignOnly: (column: string, table: string, entity: string, tables: readonly string[]) => `reads ${column}, a foreign key and not a key of ${table}; ${entity} is also loaded from ${tables.join(", ")}`,
  doesNotFit: (status: MappingStatus, columnType: string, type: string) => `${MAPPING_STATUS_WORD[status]}: ${columnType} into ${type}`,
  ruleMistake: (p: RuleProblem) => (p.t === "caseCast" ? "“CASE(… AS …)” looks like CAST(… AS …)" : `after CASE WHEN every WHEN needs a condition; “WHEN ${p.value}” has only a value`),
  mayBeEmpty: (many: string, one: string, verb: string | null) => `may be empty, but every ${many} has ${an(one)}${verb ? ` (${verb})` : ""}`,
  mayNotBeEmpty: (many: string, one: string, verb: string | null) => `may not be empty, but ${an(many)} can be without ${an(one)}${verb ? ` (${verb})` : ""}`,
  keepsRule: (rule: string) => `direct, but it keeps the rule “${cutLine(rule, 80)}”`,
  conceptName: (name: string) => `Concept ${name}`,
  // the lines' buttons (slice 63)
  renameTo: (to: string) => `Rename to ${to}`,
  markBusinessKey: "Mark as business key",
  businessKeyMarked: (name: string) => `${name} is a business key now.`,
  // "not yet covered", one per input (F12, answer 8), in this order
  leftSource: (a: string) => `${a} reads a column that left the source`,
  approvedConflict: (a: string) => `${a}'s approved source mapping has a type conflict`,
  calculationGap: (a: string) => `an input of ${a}'s calculation is not covered`,
  notApproved: (a: string) => `${a} has no approved source mapping`,
  notMapped: (a: string) => `${a} is not mapped`,
} as const;

// ---- helpers ----

/** A name compared for duplicates (D-46's spirit, step 1 answer 2): trimmed, runs of white space as one, case ignored. */
export const nameKey = (name: string): string => name.trim().replace(/\s+/g, " ").toLocaleLowerCase();

const live = <T extends { deleted_at: string | null }>(rows: readonly T[]): T[] => rows.filter((r) => r.deleted_at === null);
const NONE: readonly Attribute[] = [];
const NO_COLUMNS: readonly SourceColumn[] = [];

/** The key a copy stands for: the end of its chain of copies; null for an attribute that is no copy, or a lost link. */
export function keyOfCopy(attributeId: Uuid, attribute: (id: Uuid) => Attribute | undefined): Attribute | null {
  const start = attribute(attributeId);
  if (!start?.copied_from_attribute_id) return null;
  const seen = new Set<Uuid>([start.id]);
  let at = start;
  while (at.copied_from_attribute_id) {
    const next = attribute(at.copied_from_attribute_id);
    if (!next || seen.has(next.id)) return null; // a lost link, or a cycle (never written by the commands)
    seen.add(next.id);
    at = next;
  }
  return at;
}

/** The entities with a live card on the project's canvases (the home's scope, Q1): as model consistency's loop. */
export function projectScope(items: readonly Pick<CanvasItem, "canvas_id" | "entity_id" | "deleted_at">[], canvasIds: readonly Uuid[]): Set<Uuid> {
  const canvases = new Set(canvasIds);
  const out = new Set<Uuid>();
  for (const i of items) if (i.deleted_at === null && i.entity_id && canvases.has(i.canvas_id)) out.add(i.entity_id);
  return out;
}

// ---- the rules ----

/**
 * The model's checks: InfoMapper's groups and the modules' (each module's already built for the same input), High
 * first, InfoMapper's before the modules' within a severity; groups without items are dropped.
 */
export function modelChecks(input: CheckInput, modules: readonly ModuleChecks[] = []): ModelChecks {
  const kinds = modules.map((m) => m.namingKindOf).filter((f) => !!f);
  const kindOf = kinds.length ? (id: Uuid) => kinds.reduce<NamingRuleKind | null>((k, f) => k ?? f(id), null) : undefined;
  const all = [...infoMapperGroups(input, kindOf), ...modules.flatMap((m) => m.groups)].filter((g) => g.items.length);
  const groups = [...all.filter((g) => g.high), ...all.filter((g) => !g.high)];
  return {
    groups,
    count: groups.reduce((n, g) => n + g.items.length, 0),
    high: groups.some((g) => g.high),
    topics: modules.map((m) => m.topic),
    allWell: modules.map((m) => m.allWell),
  };
}

/** A relationship's "one" and "many" ends; null for 1:1 and many-to-many. `from_max` is the multiplicity at the from end. */
export function oneAndMany(r: Pick<Relationship, "from_entity_id" | "to_entity_id" | "from_max" | "to_max">): { one: Uuid; many: Uuid } | null {
  const fromOne = r.from_max === "1", toOne = r.to_max === "1";
  if (fromOne === toOne) return null;
  return fromOne ? { one: r.from_entity_id, many: r.to_entity_id } : { one: r.to_entity_id, many: r.from_entity_id };
}

/**
 * InfoMapper's groups, in their order: High (wrong, keysrc, types, badrule), then Normal (dup, calc, lost, norel, nokey,
 * optkey, dirrule, bk, names); empty ones included.
 * `kindOf`: a module's naming kind of an entity that is not logical (`ModuleChecks.namingKindOf`).
 */
export function infoMapperGroups({ model, lookup, scope }: CheckInput, kindOf?: (entityId: Uuid) => NamingRuleKind | null): CheckGroup[] {
  const entities = live(model.entities);
  const entityById = new Map<Uuid, Entity>();
  for (const e of entities) entityById.set(e.id, e);
  const attributeById = lookup.attribute;
  const attributesOf = (entityId: Uuid) => lookup.attributesOf.get(entityId) ?? NONE;
  const inScope = (entityId: Uuid) => entityById.has(entityId) && (!scope || scope.has(entityId));
  const logical = (entityId: Uuid) => entityById.get(entityId)?.model_level === "logical";
  const entityName = (id: Uuid) => entityById.get(id)?.name ?? "?";
  const path = (a: Attribute) => `${entityName(a.entity_id)}.${a.name}`;
  const at = (a: Attribute): CheckRef => ({ t: "attribute", id: a.id });
  // each name normalised once, each copy's key once (several rules read them)
  const nameKeys = new Map<Uuid, string>();
  const keyName = (a: Attribute) => {
    let k = nameKeys.get(a.id);
    if (k === undefined) nameKeys.set(a.id, (k = nameKey(a.name)));
    return k;
  };
  const copyKeys = new Map<Uuid, Attribute | null>();
  const keyOf = (a: Attribute) => {
    if (!a.copied_from_attribute_id) return null;
    let k = copyKeys.get(a.id);
    if (k === undefined) copyKeys.set(a.id, (k = keyOfCopy(a.id, (id) => attributeById.get(id))));
    return k;
  };

  /** Every primary key on a copy's chain of originals (slice 67, D-S3), kept once per attribute. */
  const chains = new Map<Uuid, readonly Attribute[]>();
  const attributeOf = (id: Uuid) => attributeById.get(id);
  const keysOf = (a: Attribute): readonly Attribute[] => {
    let k = chains.get(a.id);
    if (k === undefined) chains.set(a.id, (k = keysOfCopy(a, attributeOf)));
    return k;
  };

  const wrong: CheckItem[] = [], dup: CheckItem[] = [], calc: CheckItem[] = [], lost: CheckItem[] = [], norel: CheckItem[] = [], nokey: CheckItem[] = [];

  // logical relationships between two entities, by entity
  const relationships = live(model.relationships).filter((r) => r.from_entity_id !== r.to_entity_id && logical(r.from_entity_id) && logical(r.to_entity_id));
  const relatedTo = new Map<Uuid, Set<Uuid>>();
  // a many side's relationships by their one side
  const onesOf = new Map<Uuid, Map<Uuid, Relationship[]>>();
  const relate = (x: Uuid, y: Uuid) => {
    const set = relatedTo.get(x);
    if (set) set.add(y);
    else relatedTo.set(x, new Set([y]));
  };
  for (const r of relationships) {
    relate(r.from_entity_id, r.to_entity_id);
    relate(r.to_entity_id, r.from_entity_id);
    const ends = oneAndMany(r);
    if (!ends) continue;
    let ones = onesOf.get(ends.many);
    if (!ones) onesOf.set(ends.many, (ones = new Map()));
    const list = ones.get(ends.one);
    if (list) list.push(r);
    else ones.set(ends.one, [r]);
  }
  const lostName = new Map(model.lostOriginals.map((o) => [o.id, `${o.entityName}.${o.name}`]));

  const shared: GroupContext = { model, lookup, entities, inScope, entityName, path, at };
  const ofMappings = mappingRules(shared), keySource = keySourceRule(shared, keyOf), optional = optionalKeyRule(shared), businessKeys = businessKeyRule(shared);

  // one pass over the attributes of the entities in scope: dup, calc, lost and norel; since slice 66 also types, badrule,
  // dirrule, keysrc, optkey and bk, so each attribute's mappings and their inputs are looked up once
  for (const e of entities) {
    if (!inScope(e.id)) continue;
    const list = attributesOf(e.id);
    const isLogical = e.model_level === "logical";
    const related = relatedTo.get(e.id), ones = onesOf.get(e.id);
    const loads: Uuid[] = [];
    let byName: Map<string, Attribute[]> | null = null;
    const seen = new Map<string, Attribute>();
    for (const a of list) {
      // duplicate names, both levels: a second attribute of a name opens the set
      const k = keyName(a);
      const same = seen.get(k);
      if (same) {
        byName ??= new Map();
        const set = byName.get(k);
        if (set) set.push(a);
        else byName.set(k, [same, a]);
      } else seen.set(k, a);
      const mappings = isLogical ? lookup.mappingsOfAttribute.get(a.id) : undefined;
      // calculated and mapped (logical) or fed (dimensional), any status
      if (a.is_calculated) {
        ofMappings.calculation(a);
        const n = isLogical ? (mappings?.length ?? 0) : lookup.feedsOf(a.id).length;
        if (n) calc.push({ go: at(a), panels: [at(a)], marks: [at(a)] as CheckMark[], entities: [e.id], text: () => ({ name: path(a), detail: CHECK_TEXTS.calculatedToo(lookup.calculationInputs(a.id).length, n, !isLogical) }) });
      }
      const original = a.copied_from_attribute_id;
      if (mappings) {
        let bk = businessKeys.on && businessKeys.may(a), foreign = false;
        for (const m of mappings) {
          const inputs = lookup.inputsOf.get(m.id) ?? NO_COLUMNS;
          ofMappings.mapping(a, m, inputs);
          for (const c of inputs) if (!c.retired_since && !loads.includes(c.source_table_id)) loads.push(c.source_table_id);
          if (bk && businessKeys.found(a, inputs)) bk = false;
          if (original && !foreign) foreign = keySource.declared(inputs);
        }
        if (original ? foreign : a.is_primary_key) keySource.attribute(a, mappings);
      }
      if (!original) continue;
      // copies whose original was deleted, both levels
      const first = attributeById.get(original);
      if (!first) {
        lost.push({ go: at(a), panels: [at(a)], marks: [at(a)] as CheckMark[], entities: [e.id], text: () => ({ name: path(a), detail: CHECK_TEXTS.copyDeleted(lostName.get(original) ?? "an attribute") }) });
        continue;
      }
      // keys copied without a relationship (logical)
      if (!isLogical) continue;
      if (ones) optional.copy(a, first, ones);
      // slice 67 (D-S3): of every primary key on its chain, none is this entity's or a related one's; the line names the last
      const keys = keysOf(a);
      if (!keys.length || keys.some((k) => k.entity_id === e.id || related?.has(k.entity_id))) continue;
      const key = keys[keys.length - 1]!;
      norel.push({ go: at(a), panels: [at(a)], marks: [at(a)] as CheckMark[], entities: [e.id], text: () => ({ name: path(a), detail: CHECK_TEXTS.notRelated(path(key), e.name, entityName(key.entity_id)) }) });
    }
    keySource.loads(e.id, loads);
    if (byName) {
      for (const set of byName.values()) {
        const refs = set.map(at);
        dup.push({ go: refs[1]!, panels: refs, marks: refs as CheckMark[], entities: [e.id], text: () => ({ name: `${e.name}: ${set.map((a) => a.name).join(", ")}`, detail: CHECK_TEXTS.sameName(set.length) }) });
      }
    }
  }

  // what an entity holds of other entities' keys, once per entity: its copies' keys and its foreign keys' names
  const held = new Map<Uuid, { keys: Set<Uuid>; names: Set<string> }>();
  const carriedBy = (entityId: Uuid) => {
    let h = held.get(entityId);
    if (!h) {
      h = { keys: new Set(), names: new Set() };
      for (const a of attributesOf(entityId)) {
        // slice 67 (D-S3): a copy holds every primary key on its chain, not only the one at its end
        if (a.copied_from_attribute_id) for (const key of keysOf(a)) h.keys.add(key.id);
        if (a.is_foreign_key) h.names.add(keyName(a));
      }
      held.set(entityId, h);
    }
    return h;
  };

  // one-to-many relationships: the wrong way, and no copied key (1:1, M:N and self relationships are not checked)
  const wrongSeen = new Set<Uuid>();
  for (const r of relationships) {
    if (!inScope(r.from_entity_id) && !inScope(r.to_entity_id)) continue;
    const ends = oneAndMany(r);
    if (!ends) continue;
    const { one, many } = ends;
    const rel: CheckRef = { t: "relationship", id: r.id };
    const verb = r.label?.trim() || null;
    const oneList = attributesOf(one);
    const h = carriedBy(many);
    let missing: Attribute[] | null = null;
    for (const a of oneList) if (a.is_primary_key && !h.keys.has(a.id) && !h.names.has(keyName(a))) (missing ??= []).push(a);
    if (missing) {
      const keys = missing;
      const manyRef: CheckMark = { t: "entity", id: many };
      nokey.push({ go: rel, panels: [rel, manyRef], marks: [manyRef], entities: [one, many], text: () => ({ name: `${entityName(one)} – ${entityName(many)}${verb ? ` (${verb})` : ""}`, detail: CHECK_TEXTS.noCopy(entityName(many), keys.map((k) => k.name)) }) });
    }
    for (const a of oneList) {
      const key = keyOf(a);
      if (!key?.is_primary_key || key.entity_id !== many || wrongSeen.has(a.id)) continue;
      wrongSeen.add(a.id);
      wrong.push({ go: at(a), panels: [at(a), rel], marks: [at(a)] as CheckMark[], entities: [one, many], text: () => ({ name: path(a), detail: CHECK_TEXTS.copyOneSide(path(key), entityName(one), verb) }) });
    }
  }

  type GroupId = "wrong" | "keysrc" | "types" | "badrule" | "dup" | "calc" | "lost" | "norel" | "nokey" | "optkey" | "dirrule" | "bk" | "names";
  const group = (id: GroupId, items: CheckItem[], high = false): CheckGroup => ({ id, ...CHECK_TEXTS[id], high, items });
  return [
    group("wrong", wrong, true),
    group("keysrc", keySource.items(), true),
    group("types", ofMappings.types, true),
    group("badrule", ofMappings.badrule, true),
    group("dup", dup),
    group("calc", calc),
    group("lost", lost),
    group("norel", norel),
    group("nokey", nokey),
    group("optkey", optional.items),
    group("dirrule", ofMappings.dirrule),
    group("bk", businessKeys.items),
    group("names", namingItems(shared, kindOf)),
  ];
}

/** What the rules of slices 63 and 66 share with the others: read once in `infoMapperGroups`. */
interface GroupContext {
  model: CheckModel;
  lookup: ModelLookup;
  /** Live entities in the model's order. */
  entities: readonly Entity[];
  inScope: (entityId: Uuid) => boolean;
  entityName: (id: Uuid) => string;
  path: (a: Attribute) => string;
  at: (a: Attribute) => CheckRef;
}

/** "table.column", the table's name looked up once per run. */
function columnNamer(model: Pick<CheckModel, "sourceTables">): { table: (id: Uuid) => string; column: (c: Pick<SourceColumn, "name" | "source_table_id">) => string } {
  let names: Map<Uuid, string> | null = null;
  const table = (id: Uuid) => (names ??= new Map(model.sourceTables.map((t) => [t.id, t.name]))).get(id) ?? "?";
  return { table, column: (c) => `${table(c.source_table_id)}.${c.name}` };
}

/**
 * What the mappings themselves say (slice 66): types that do not fit (E1: the mapping panel's rule, retired inputs left
 * out), rules that cannot run (E3: a transformation's rule and a calculation's, at both levels) and direct mappings that
 * keep a rule (E4). One line per mapping, whatever its status; its mark is on the attribute's row. Asked once per
 * mapping by the pass over the attributes, cheapest question first.
 */
function mappingRules({ model, path, at }: GroupContext) {
  const types: CheckItem[] = [], badrule: CheckItem[] = [], dirrule: CheckItem[] = [];
  const names = columnNamer(model);
  const fits = typeFits();
  const item = (a: Attribute, m: Mapping, inputs: readonly SourceColumn[], detail: () => string): CheckItem => {
    const go: CheckRef = { t: "map", id: m.id };
    return { go, panels: [go, at(a)], marks: [{ t: "attribute", id: a.id }], entities: [a.entity_id], text: () => ({ name: `${inputs.map(names.column).join(" + ")} → ${path(a)}`, detail: detail() }) };
  };
  return {
    types, badrule, dirrule,
    calculation(a: Attribute) {
      const mistake = ruleProblem(a.calc_rule);
      if (mistake) badrule.push({ go: at(a), panels: [at(a)], marks: [{ t: "attribute", id: a.id }], entities: [a.entity_id], text: () => ({ name: path(a), detail: CHECK_TEXTS.ruleMistake(mistake) }) });
    },
    mapping(a: Attribute, m: Mapping, inputs: readonly SourceColumn[]) {
      const rule = m.rule_expression?.trim();
      // a transformation with a rule never has a type conflict (`checkMappingTypes`)
      if (rule && m.kind === "transform") {
        const problem = ruleProblem(rule);
        if (problem) badrule.push(item(a, m, inputs, () => CHECK_TEXTS.ruleMistake(problem)));
        return;
      }
      let differ = false;
      for (const c of inputs) if (!c.retired_since && !fits(a, c)) differ = true;
      if (differ) {
        const conflict = mappingTypeConflict(m, a, inputs)!;
        types.push(item(a, m, inputs, () => (conflict.column ? CHECK_TEXTS.doesNotFit(m.status, formatColumnType(conflict.column), formatAttributeType(a)) : conflict.message)));
      }
      if (rule) dirrule.push(item(a, m, inputs, () => CHECK_TEXTS.keepsRule(rule)));
    },
  };
}

/**
 * Keys loaded from the wrong table (slice 66, E2, D-T2), logical attributes, one line per attribute:
 *   (a) a copy that stands for a primary key of entity P reads a column with declared foreign keys, none of which leads
 *       to a table that loads P, and the column's own table does not load P either. Every input of the mapping must be
 *       such a column: a rule that joins the right table in is not a mistake.
 *   (b) a primary key that is no copy reads a column that is a foreign key and no key of its table, while its entity is
 *       also loaded from another table.
 * A table loads an entity when a mapping of any status of any of its attributes reads a column of it that is not
 * retired. A foreign key leads on through the keys of the tables it reaches (T1's key, itself a foreign key to T2).
 * Composite keys are read column by column; foreign keys that left the source are left out.
 * The pass over the attributes says which tables load the entities it reads (`loads`) and which attributes may be such a
 * key (`attribute`); `items` decides, once every table is known.
 */
function keySourceRule({ model, lookup, entityName, path, at }: GroupContext, keyOf: (a: Attribute) => Attribute | null) {
  const names = columnNamer(model);
  const inputsOf = (m: Mapping) => (lookup.inputsOf.get(m.id) ?? []).filter((c) => !c.retired_since);
  // the tables that load an entity: few, so a list
  const loadedBy = new Map<Uuid, Uuid[]>();
  const tablesOf = (entityId: Uuid): readonly Uuid[] => {
    let tables = loadedBy.get(entityId);
    if (!tables) {
      loadedBy.set(entityId, (tables = []));
      for (const a of lookup.attributesOf.get(entityId) ?? NONE) for (const m of lookup.mappingsOfAttribute.get(a.id) ?? []) for (const c of inputsOf(m)) if (!tables.includes(c.source_table_id)) tables.push(c.source_table_id);
    }
    return tables;
  };
  // the declared foreign keys by their column
  type Target = { table: Uuid; column: Uuid };
  const keys = new Map<Uuid, Target[]>();
  if (model.sourceRelationshipColumns.length) {
    const there = new Map<Uuid, Uuid>();
    for (const r of model.sourceRelationships) if (r.deleted_at === null && r.missing_since === null) there.set(r.id, r.to_source_table_id);
    for (const p of model.sourceRelationshipColumns) {
      const table = p.deleted_at === null ? there.get(p.source_relationship_id) : undefined;
      if (!table) continue;
      const list = keys.get(p.from_column_id);
      if (list) list.push({ table, column: p.to_column_id });
      else keys.set(p.from_column_id, [{ table, column: p.to_column_id }]);
    }
  }
  const targetsOf = (columnId: Uuid): readonly Target[] => keys.get(columnId) ?? [];
  const leadsTo = (columnId: Uuid, tables: readonly Uuid[], seen: Uuid[] = []): boolean => {
    if (seen.includes(columnId)) return false;
    seen.push(columnId);
    return targetsOf(columnId).some((t) => tables.includes(t.table) || leadsTo(t.column, tables, seen));
  };
  const tableNames = (ids: Iterable<Uuid>) => [...new Set([...ids].map(names.table))].sort((x, y) => x.localeCompare(y));

  const candidates: { a: Attribute; mappings: readonly Mapping[] }[] = [];
  return {
    loads: (entityId: Uuid, tables: Uuid[]) => void loadedBy.set(entityId, tables),
    /** Whether a mapping's inputs could make a copy such a key: each a declared foreign key. */
    declared: (inputs: readonly SourceColumn[]) => keys.size > 0 && inputs.every((c) => !!c.retired_since || keys.has(c.id)),
    attribute: (a: Attribute, mappings: readonly Mapping[]) => void candidates.push({ a, mappings }),
    items(): CheckItem[] {
      const out: CheckItem[] = [];
      const push = (a: Attribute, detail: () => string) => out.push({ go: at(a), panels: [at(a)], marks: [{ t: "attribute", id: a.id }], entities: [a.entity_id], text: () => ({ name: path(a), detail: detail() }) });
      for (const { a, mappings } of candidates) {
        if (a.copied_from_attribute_id) {
          const key = keyOf(a);
          if (!key?.is_primary_key) continue;
          const loads = tablesOf(key.entity_id);
          if (!loads.length) continue;
          const elsewhere = (c: SourceColumn) => !loads.includes(c.source_table_id) && keys.has(c.id) && !leadsTo(c.id, loads);
          for (const m of mappings) {
            const inputs = inputsOf(m);
            if (!inputs.length || !inputs.every(elsewhere)) continue;
            const c = inputs[0]!;
            push(a, () => CHECK_TEXTS.wrongTable(names.column(c), tableNames(targetsOf(c.id).map((t) => t.table)), entityName(key.entity_id), tableNames(loads)));
            break;
          }
        } else {
          const loads = tablesOf(a.entity_id);
          if (loads.length < 2) continue;
          const c = mappings.flatMap(inputsOf).find((x) => !x.is_primary_key && (x.is_foreign_key || keys.has(x.id)));
          if (c) push(a, () => CHECK_TEXTS.foreignOnly(names.column(c), names.table(c.source_table_id), entityName(a.entity_id), tableNames(loads.filter((t) => t !== c.source_table_id))));
        }
      }
      return out;
    },
  };
}

/**
 * Optional keys against their relationship (slice 66, E5, D-T3): a logical copy that is a foreign key, and the one side's
 * minimum of the relationship it stands for. The relationship is the one of the first original on the copy's chain that
 * is a primary key of an entity on the one side of a relationship to the copy's entity (`ones`: that entity's
 * relationships by their one side, never to itself). Several relationships between the two entities count only when their
 * minimums agree: the model does not say which key carries which. Left out: a copy that is part of the primary key and
 * may be empty ("Not finished yet" lists it), and a copy that may be empty because its original may be (D-S4 a: the
 * original is listed there).
 */
function optionalKeyRule({ lookup, entityName, path, at }: GroupContext) {
  const items: CheckItem[] = [];
  return {
    items,
    copy(a: Attribute, first: Attribute, ones: ReadonlyMap<Uuid, readonly Relationship[]>) {
      if (!a.is_foreign_key || (a.is_primary_key && a.is_nullable)) return;
      let original: Attribute | undefined = first;
      let stands: readonly Relationship[] | undefined;
      let seen: Uuid[] | null = null;
      for (;;) {
        if (original.is_primary_key) stands = ones.get(original.entity_id);
        if (stands || !original.copied_from_attribute_id) break;
        (seen ??= [a.id]).push(original.id);
        original = lookup.attribute.get(original.copied_from_attribute_id);
        if (!original || seen.includes(original.id)) return;
      }
      if (!stands) return;
      const one: Uuid = original.entity_id;
      const minimum = (r: Relationship) => (r.from_entity_id === one ? r.from_min : r.to_min);
      const min = minimum(stands[0]!);
      const mandatory = min === 1;
      if (a.is_nullable !== mandatory || (a.is_nullable && original.is_nullable) || stands.some((r) => minimum(r) !== min)) return;
      const verb = stands.length === 1 ? stands[0]!.label?.trim() || null : null;
      items.push({
        go: at(a),
        panels: [at(a), ...stands.map((r): CheckRef => ({ t: "relationship", id: r.id }))],
        marks: [{ t: "attribute", id: a.id }],
        entities: [a.entity_id, one],
        text: () => ({ name: path(a), detail: (mandatory ? CHECK_TEXTS.mayBeEmpty : CHECK_TEXTS.mayNotBeEmpty)(entityName(a.entity_id), entityName(one), verb) }),
      });
    },
  };
}

/** Whether an attribute is a foreign key or a copy: the BK check leaves it out (D-S1 a), the key suffixes too. */
const foreignOrCopy = (a: Attribute) => a.is_foreign_key || a.copied_from_attribute_id !== null;

/**
 * Business keys in the source, not in the model (slice 63, N2; acceptance § 6, D-T8): a live logical attribute that is
 * neither a business key nor a primary key nor a foreign key or copy (D-S1 a), with a mapping of any status whose live
 * input reads a column with the built-in classification `BK` that is not retired. Only its own mappings count.
 */
function businessKeyRule({ model, path, at }: GroupContext) {
  const classes = classificationIndex(model.classifications, model.classificationLinks);
  const names = columnNamer(model);
  const items: CheckItem[] = [];
  return {
    items,
    on: classes.byCode.has("BK"),
    may: (a: Attribute) => !a.is_business_key && !a.is_primary_key && !foreignOrCopy(a),
    /** Whether one of a mapping's inputs is such a column; the attribute is then listed, once. */
    found(a: Attribute, inputs: readonly SourceColumn[]): boolean {
      const column = inputs.find((c) => c.retired_since === null && classes.has(c.id, "BK"));
      if (column) items.push({ go: at(a), panels: [at(a)], marks: [{ t: "attribute", id: a.id }], entities: [a.entity_id], fix: () => ({ t: "businessKey", id: a.id, version: a.version }), text: () => ({ name: path(a), detail: CHECK_TEXTS.bkInSource(names.column(column)) }) });
      return !!column;
    },
  };
}

/** An attribute's key facts for the naming rules: a logical attribute's only; null at the dimensional level (N4 a). */
export function keyFactsOf(a: Attribute, logical: boolean, primaryKeys: number): KeyFacts | null {
  if (!logical) return null;
  return { primaryKey: a.is_primary_key, singlePrimaryKey: a.is_primary_key && primaryKeys === 1, businessKey: a.is_business_key, foreignOrCopy: foreignOrCopy(a) };
}

/** An entity's naming kind: `entity` for a logical one, a module's for any other (none without a module). */
export const entityNamingKind = (e: Pick<Entity, "id" | "model_level">, kindOf?: (entityId: Uuid) => NamingRuleKind | null): NamingRuleKind | null =>
  e.model_level === "logical" ? "entity" : (kindOf?.(e.id) ?? null);

/**
 * Names that break the naming rules (slice 63, N4–N6; acceptance § 4): the concepts of the entities in scope, the
 * entities (a fact's or a dimension's by its module's kind), their attributes (keys at the logical level only) and the
 * labels of relationships with an end in scope; each with its proposal, and «Rename to …» when there is one.
 */
function namingItems({ model, lookup, entities, inScope, entityName, path, at }: GroupContext, kindOf?: (entityId: Uuid) => NamingRuleKind | null): CheckItem[] {
  const rules = rulesByKind(model.namingRules);
  if (!rules.size) return [];
  // D-S11 (a): each distinct name judged once; a proposal only where a line's words or its button are read
  const names = nameJudge(rules);
  const out: CheckItem[] = [];
  const concepts = new Map(model.concepts.filter((c) => c.deleted_at === null).map((c) => [c.id, c]));
  const conceptSeen = new Set<Uuid>();
  const hasAttributeRule = rules.has("attribute");
  const rename = (target: NameTarget, kind: NamingRuleKind, row: { id: Uuid; version: number }, name: string, keys?: KeyFacts | null) => (): CheckFix | undefined => {
    const to = names.judge(kind, name, keys)?.proposal;
    return to ? { t: "rename", target, id: row.id, version: row.version, to } : undefined;
  };
  const detail = (kind: NamingRuleKind, name: string, keys?: KeyFacts | null) => nameLineDetail(kind, names.judge(kind, name, keys)!);
  for (const e of entities) {
    if (!inScope(e.id)) continue;
    const ent = { t: "entity", id: e.id } as const;
    // the concept, once, at its first entity in scope
    const c = concepts.get(e.concept_id);
    if (c && !conceptSeen.has(c.id)) {
      conceptSeen.add(c.id);
      if (names.breaks("concept", c.name))
        out.push({ go: ent, panels: [], marks: [], entities: [e.id], fix: rename("concept", "concept", c, c.name), text: () => ({ name: CHECK_TEXTS.conceptName(c.name), detail: detail("concept", c.name) }) });
    }
    const kind = entityNamingKind(e, kindOf);
    if (kind && names.breaks(kind, e.name))
      out.push({ go: ent, panels: [ent], marks: [ent], entities: [e.id], fix: rename("entity", kind, e, e.name), text: () => ({ name: e.name, detail: detail(kind, e.name) }) });
    if (!hasAttributeRule) continue;
    const list = lookup.attributesOf.get(e.id) ?? [];
    const logical = e.model_level === "logical";
    let primaryKeys = 0;
    if (logical) for (const a of list) if (a.is_primary_key) primaryKeys++;
    for (const a of list) {
      const keys = keyFactsOf(a, logical, primaryKeys);
      if (!names.breaks("attribute", a.name, keys)) continue;
      out.push({ go: at(a), panels: [at(a)], marks: [{ t: "attribute", id: a.id }], entities: [e.id], fix: rename("attribute", "attribute", a, a.name, keys), text: () => ({ name: path(a), detail: detail("attribute", a.name, keys) }) });
    }
  }
  if (rules.has("relationship")) {
    for (const r of model.relationships) {
      const label = r.label?.trim();
      if (r.deleted_at !== null || !label || !(inScope(r.from_entity_id) || inScope(r.to_entity_id)) || !names.breaks("relationship", label)) continue;
      const rel: CheckRef = { t: "relationship", id: r.id };
      out.push({ go: rel, panels: [rel], marks: [], entities: [...new Set([r.from_entity_id, r.to_entity_id])], fix: rename("relationship", "relationship", r, label), text: () => ({ name: `${entityName(r.from_entity_id)} – ${entityName(r.to_entity_id)} (${label})`, detail: detail("relationship", label) }) });
    }
  }
  return out;
}

/**
 * Why a logical attribute is not covered by D-31's rule, as a check's words (F12, step 1 answer 8), in this order: a
 * column that left the source, an approved mapping with a type conflict, a calculation's input, no approved mapping, not
 * mapped. Null when it is covered. For a module's "not yet covered" lines.
 */
export function coverageGapText(lookup: ModelLookup, attributeId: Uuid): string | null {
  if (lookup.coverageOf(attributeId) === "covered") return null;
  const name = lookup.attribute.get(attributeId)?.name ?? "?";
  const mappings = lookup.mappingsOfAttribute.get(attributeId) ?? [];
  if (mappings.some((m) => (lookup.inputsOf.get(m.id) ?? []).some((c) => c.missing_since !== null))) return CHECK_TEXTS.leftSource(name);
  if (lookup.gapReason(attributeId) === "type_conflict") return CHECK_TEXTS.approvedConflict(name);
  if (lookup.calculationInputs(attributeId).length) return CHECK_TEXTS.calculationGap(name);
  return mappings.length ? CHECK_TEXTS.notApproved(name) : CHECK_TEXTS.notMapped(name);
}

// ---- the index: marks and counts at once, lists when they are shown ----

export interface IndexedItem {
  group: Pick<CheckGroup, "id" | "title" | "short" | "high" | "module">;
  item: CheckItem;
}

/** A card mark: its severity and its groups (ids, in the groups' order). Its title is built where the card is drawn. */
export interface CheckMarkInfo {
  high: boolean;
  groups: readonly string[];
  /** How many items it stands for ("Model checks: {n}"). */
  n: number;
}

export interface CheckIndex {
  count: number;
  high: boolean;
  /** An entity card header's mark: its own items and its attributes' rows' items. */
  entityMark(entityId: Uuid): CheckMarkInfo | undefined;
  /** An attribute row's mark. */
  rowMark(attributeId: Uuid): CheckMarkInfo | undefined;
  /** How many items name an entity with a card on a canvas, and whether one is High (the status bar, the panel's group). */
  countOn(entityIds: Iterable<Uuid>): { count: number; high: boolean };
  // the lists below are built on their first call
  /** Every item, High first, in the groups' order. */
  all(): readonly IndexedItem[];
  /** The items a panel lists for its object, High first. An entity's also has its attributes' items. */
  panel(ref: CheckRef): IndexedItem[];
  /** How many fact hints an entity has (its panel counts them; the Fact section lists them). */
  hintsOf(entityId: Uuid): number;
  /** The items behind a header's or a row's mark, for its title (`markTitle`). */
  entityItems(entityId: Uuid): readonly IndexedItem[];
  rowItems(attributeId: Uuid): readonly IndexedItem[];
  /** The items that name an entity with a card on a canvas, High first. */
  onCanvas(entityIds: Iterable<Uuid>): IndexedItem[];
}

export const refKey = (r: CheckRef): string => (r.t === "ext" ? `ext:${r.kind}:${r.id}` : `${r.t}:${r.id}`);

/** The marks' title (prototype `chkTitle`): "Model checks: {n}" and up to six "{group}: {name or hint}", then "…". */
export function markTitle(items: readonly IndexedItem[]): string {
  const parts = [...new Set(items.slice(0, 64).map((l) => { const t = l.item.text(); return `${l.group.title}: ${l.item.hintOf ? t.detail : t.name}`; }))];
  return [`${CHECK_TEXTS.title}: ${items.length}`, ...parts.slice(0, 6), ...(items.length > 6 ? ["…"] : [])].join("\n");
}

/**
 * The index of a model's checks, built once per data version. `entityOf` gives an attribute's entity (a row's mark also
 * marks its card's header; an entity's panel lists its attributes' items). The marks and the counts are worked out at
 * once; every list on its first call.
 */
export function checkIndex(checks: Pick<ModelChecks, "groups" | "count" | "high">, entityOf: (attributeId: Uuid) => Uuid | undefined): CheckIndex {
  type Mark = { high: boolean; groups: string[]; n: number; last: CheckItem | null };
  const entityMarks = new Map<Uuid, Mark>();
  const rowMarks = new Map<Uuid, Mark>();
  // an item counts once per element, however many of its marks fall on it (a duplicate's rows on one header)
  const note = (map: Map<Uuid, Mark>, id: Uuid, g: CheckGroup, item: CheckItem) => {
    const m = map.get(id);
    if (!m) map.set(id, { high: g.high, groups: [g.id], n: 1, last: item });
    else if (m.last !== item) {
      m.high ||= g.high;
      m.n++;
      m.last = item;
      if (m.groups[m.groups.length - 1] !== g.id) m.groups.push(g.id);
    }
  };
  for (const g of checks.groups) {
    for (const item of g.items) {
      for (const k of item.marks) {
        if (k.t === "attribute") {
          note(rowMarks, k.id, g, item);
          const e = entityOf(k.id);
          if (e) note(entityMarks, e, g, item);
        } else note(entityMarks, k.id, g, item);
      }
    }
  }
  const info = (m: Mark | undefined): CheckMarkInfo | undefined => (m ? { high: m.high, groups: m.groups, n: m.n } : undefined);

  let lists: ReturnType<typeof buildLists> | null = null;
  const built = () => (lists ??= buildLists(checks.groups, entityOf));
  return {
    count: checks.count,
    high: checks.high,
    entityMark: (id) => info(entityMarks.get(id)),
    rowMark: (id) => info(rowMarks.get(id)),
    countOn(entityIds) {
      const on = entityIds instanceof Set ? (entityIds as ReadonlySet<Uuid>) : new Set(entityIds);
      let count = 0, high = false;
      for (const g of checks.groups) for (const item of g.items) if (item.entities.some((e) => on.has(e))) {
        count++;
        high ||= g.high;
      }
      return { count, high };
    },
    all: () => built().all,
    panel(ref) {
      const l = built();
      const own = l.byPanel.get(refKey(ref)) ?? [];
      if (ref.t !== "entity") return own;
      const set = new Set([...own, ...(l.byEntityPanel.get(ref.id) ?? [])]);
      return l.all.filter((x) => set.has(x));
    },
    hintsOf: (id) => built().hints.get(id) ?? 0,
    entityItems: (id) => built().byEntity.get(id) ?? [],
    rowItems: (id) => built().byRow.get(id) ?? [],
    onCanvas(entityIds) {
      const on = new Set(entityIds);
      return built().all.filter((x) => x.item.entities.some((e) => on.has(e)));
    },
  };
}

function buildLists(groups: readonly CheckGroup[], entityOf: (attributeId: Uuid) => Uuid | undefined) {
  const all: IndexedItem[] = groups.flatMap((g) => {
    const group = { id: g.id, title: g.title, short: g.short, high: g.high, ...(g.module ? { module: g.module } : {}) };
    return g.items.map((item) => ({ group, item }));
  });
  const put = <K>(map: Map<K, IndexedItem[]>, key: K, l: IndexedItem) => {
    const list = map.get(key);
    if (!list) map.set(key, [l]);
    else if (list[list.length - 1] !== l) list.push(l);
  };
  const byPanel = new Map<string, IndexedItem[]>();
  const byEntityPanel = new Map<Uuid, IndexedItem[]>();
  const byEntity = new Map<Uuid, IndexedItem[]>();
  const byRow = new Map<Uuid, IndexedItem[]>();
  const hints = new Map<Uuid, number>();
  for (const l of all) {
    for (const r of l.item.panels) {
      put(byPanel, refKey(r), l);
      const entity = r.t === "attribute" ? entityOf(r.id) : undefined;
      if (entity) put(byEntityPanel, entity, l);
    }
    for (const m of l.item.marks) {
      if (m.t === "attribute") {
        put(byRow, m.id, l);
        const entity = entityOf(m.id);
        if (entity) put(byEntity, entity, l);
      } else put(byEntity, m.id, l);
    }
    if (l.item.hintOf) hints.set(l.item.hintOf, (hints.get(l.item.hintOf) ?? 0) + 1);
  }
  return { all, byPanel, byEntityPanel, byEntity, byRow, hints };
}
