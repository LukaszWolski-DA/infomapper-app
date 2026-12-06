// Conditions across layers and the query line (slice 40, S40-04; acceptance C1, C6, C7, § 2.6, § 5, § 6; the prototype's
// `CLAYERS`, `nb`, `condOk`, `condLabel` and `queryLine`, without the catalog's own layers). Pure.
//
// - **A condition:** Has or Has no × a layer (a mapping; a requirement or rule; a relationship; a definition; personal
//   data) × an optional "where" (a mapping's source system or status; a requirement's kind, status, priority or name; a
//   relationship's other entity) with its values, any of them. Every condition and every facet must hold.
// - **What counts** (C1): an entity's attributes' mappings; a column's and a table's mappings; requirements by their
//   scope (the lineage's `requirementsOf`, so an entity has its attributes' and a column those of the attributes it
//   feeds); personal data by § 6. A fact or a dimension counts as an entity, a measure or a key as an attribute (C5).
// - **Where it applies** (§ 2.6): a condition keeps only the kinds where its layer can exist; another kind drops out
//   under "has" and "has no" alike.
// - **In the address** (C7): `c={has|no}.{layer}` or `c={has|no}.{layer}.{field}:{v1}|{v2}`, values by key or folded
//   name, never an id; a malformed one is dropped when read, a value no item in scope has is dropped from the answer
//   (and a condition whose every value went with it).

import { foldText } from "@/domain/catalog/fold";
import type { CatalogItem } from "@/domain/catalog/items";
import type { Uuid } from "@/domain/ids";
import type { LineageIndex, LineageTarget } from "@/domain/model/lineage";
import type { ModelLookup } from "@/domain/model/requirements";
import { KIND_NAMES, PRIORITY_NAMES, STATUS_NAMES } from "@/domain/model/requirements";
import type { WorkspaceSnapshot } from "@/domain/model/workspace-model";
import type { ModuleTable } from "@/domain/types";
import { REQUIREMENT_KINDS, REQUIREMENT_PRIORITIES, REQUIREMENT_STATUSES } from "@/domain/types";
import { GAP_WORDS, type FilterLabel } from "./facets";
import { entryTargetOf } from "./entry";
import { personalDataRule } from "./personal-data";

export type ConditionLayer = "mapping" | "requirement" | "relationship" | "definition" | "pii" | "people" | "entry";

/** The layers in the dialog's order, with their "where" fields (the prototype's `CLAYERS`, the PRD's). */
export const CONDITION_LAYERS: readonly { key: ConditionLayer; label: string; fields: readonly { key: string; label: string }[] }[] = [
  { key: "mapping", label: "Mapping", fields: [{ key: "system", label: "Source system" }, { key: "status", label: "Status" }] },
  {
    key: "requirement",
    label: "Requirement or rule",
    fields: [
      { key: "kind", label: "Kind" },
      { key: "status", label: "Status" },
      { key: "priority", label: "Priority" },
      { key: "name", label: "Requirement" },
    ],
  },
  { key: "relationship", label: "Relationship", fields: [{ key: "other", label: "Related entity" }] },
  { key: "definition", label: "Definition", fields: [] },
  { key: "pii", label: "Personal data", fields: [] },
  // slice 44 (S44-04): the effective owner and steward, "where" one of the two roles
  { key: "people", label: "Owner or steward", fields: [{ key: "role", label: "Role" }] },
  // slice 45 (S45-03): whether the item has a catalog entry, whatever it holds; no "where" (the people and tags have theirs)
  { key: "entry", label: "Catalog entry", fields: [] },
];

/** At most this many conditions, each with at most `CONDITION_VALUES_MAX` values (§ 5). */
export const CONDITIONS_MAX = 10;
export const CONDITION_VALUES_MAX = 10;
const VALUE_MAX = 200;

export interface Condition {
  readonly has: boolean;
  readonly layer: ConditionLayer;
  /** The "where" field, or none (any of the layer). */
  readonly field: string | null;
  /** The values, any of them (empty without a field). */
  readonly values: readonly string[];
}

const MAPPING_STATUS_WORDS: Readonly<Record<string, string>> = { draft: "Draft", review: "In review", approved: "Approved" };
/** The fixed values of a field: their keys and words. */
const FIXED: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  "mapping.status": MAPPING_STATUS_WORDS,
  "requirement.kind": Object.fromEntries(REQUIREMENT_KINDS.map((k) => [k, KIND_NAMES[k]])),
  "requirement.status": Object.fromEntries(REQUIREMENT_STATUSES.map((k) => [k, STATUS_NAMES[k]])),
  "requirement.priority": Object.fromEntries(REQUIREMENT_PRIORITIES.map((k) => [k, PRIORITY_NAMES[k]])),
  "people.role": { owner: "Owner", steward: "Data steward" },
};
/** Fields whose values are names, folded (a requirement by its key, folded too). */
const NAMED = new Set(["mapping.system", "requirement.name", "relationship.other"]);

const layerOf = (key: string) => CONDITION_LAYERS.find((l) => l.key === key);

export const conditionToken = (c: Condition): string =>
  `${c.has ? "has" : "no"}.${c.layer}${c.field ? `.${c.field}:${c.values.join("|")}` : ""}`;

/** A condition read from the address, normalised, or null when it is not one (C7: dropped, never an error). */
export function parseCondition(raw: string): Condition | null {
  const m = /^(has|no)\.([a-z]+)(?:\.([a-z]+):(.+))?$/s.exec(raw);
  if (!m) return null;
  const layer = layerOf(m[2]!);
  if (!layer) return null;
  const has = m[1] === "has";
  if (!m[3]) return { has, layer: layer.key, field: null, values: [] };
  const field = m[3];
  if (!layer.fields.some((f) => f.key === field)) return null;
  const at = `${layer.key}.${field}`;
  const values: string[] = [];
  for (const v of m[4]!.split("|")) {
    const value = NAMED.has(at) ? foldText(v).trim() : v;
    if (!value || value.length > VALUE_MAX) continue;
    if (!NAMED.has(at) && !FIXED[at]?.[value]) continue;
    if (!values.includes(value) && values.length < CONDITION_VALUES_MAX) values.push(value);
  }
  return values.length ? { has, layer: layer.key, field, values } : null;
}

/** The conditions of an address, each once, the first `CONDITIONS_MAX`. */
export function conditionsOf(raw: readonly string[]): string[] {
  const out: string[] = [];
  for (const r of raw) {
    const c = parseCondition(r);
    const t = c && conditionToken(c);
    if (t && !out.includes(t) && out.length < CONDITIONS_MAX) out.push(t);
  }
  return out;
}

/** What one item has in each layer, or null where the layer does not apply to its kind (§ 2.6). */
export interface ItemLayers {
  readonly mapping: readonly { readonly system: readonly string[]; readonly status: string }[] | null;
  readonly requirement: readonly { readonly kind: string; readonly status: string; readonly priority: string; readonly name: string }[] | null;
  readonly relationship: readonly { readonly other: string }[] | null;
  readonly definition: boolean | null;
  readonly pii: boolean | null;
  /** Slice 44: the roles the item has a name for (own or inherited); null for a kind without Responsibility. */
  readonly people: readonly { readonly role: string }[] | null;
  /** Slice 45: whether it has a live catalog entry; null for a kind without a place for one (a dimensional mapping). */
  readonly entry: boolean | null;
}

/** What the conditions read of one workspace's lineage. */
export interface ConditionLineage {
  readonly index: LineageIndex;
  readonly lookup: ModelLookup;
  readonly target: (item: CatalogItem) => LineageTarget | null;
}

/** A value a field may take in scope, with its words. */
export interface ConditionOption {
  readonly value: string;
  readonly label: string;
}

/** Every value each named field has in scope, keyed `{layer}.{field}`. */
export type ConditionOptions = Map<string, Map<string, string>>;

/** C6: the kinds whose definition the modeller writes. */
const DEFINED_KINDS: ReadonlySet<string> = new Set(["concept", "entity", "attribute", "relationship", "requirement", "classification", "stereotype", "fact", "dimension", "measure", "key"]);
const ENTITY_KINDS: ReadonlySet<string> = new Set(["entity", "fact", "dimension"]);
const ATTRIBUTE_KINDS: ReadonlySet<string> = new Set(["attribute", "measure", "key"]);
const MAPPING_KINDS: ReadonlySet<string> = new Set([...ENTITY_KINDS, ...ATTRIBUTE_KINDS, "concept", "source_column", "source_table"]);
const NO_REQUIREMENTS: ReadonlySet<string> = new Set(["requirement", "classification", "stereotype"]);
const RELATIONSHIP_KINDS: ReadonlySet<string> = new Set([...ENTITY_KINDS, ...ATTRIBUTE_KINDS, "concept"]);

/** Every item's layers in one workspace, and the named values the dialog offers (`options`, filled as it goes). */
export function workspaceItemLayers(snapshot: WorkspaceSnapshot<ModuleTable>, items: readonly CatalogItem[], lineage: ConditionLineage, options: ConditionOptions): Map<string, ItemLayers> {
  const m = snapshot.model;
  const l = lineage.lookup;
  const systems = new Map(m.sourceSystems.map((s) => [s.id, s.name]));
  const tables = new Map(m.sourceTables.filter((t) => t.deleted_at === null).map((t) => [t.id, t]));
  const entities = new Map(m.entities.filter((e) => e.deleted_at === null).map((e) => [e.id, e]));
  const conceptEntities = new Map<Uuid, Uuid[]>();
  for (const e of entities.values()) (conceptEntities.get(e.concept_id) ?? conceptEntities.set(e.concept_id, []).get(e.concept_id)!).push(e.id);
  const relationships = m.relationships.filter((r) => r.deleted_at === null && entities.has(r.from_entity_id) && entities.has(r.to_entity_id));
  const requirements = new Map(snapshot.requirements.filter((r) => r.deleted_at === null).map((r) => [r.id, r]));
  const offer = (key: string, value: string, label: string) => {
    const map = options.get(key) ?? options.set(key, new Map()).get(key)!;
    if (!map.has(value)) map.set(value, label);
  };

  // a mapping or a feed: its systems (its inputs' sources) and its status
  const systemNames = (ids: readonly Uuid[]) => ids.map((s) => systems.get(s)).filter((x): x is string => !!x);
  const mappingRow = (id: Uuid) => {
    const x = l.mapping.get(id)!;
    const names = systemNames([...new Set((l.inputsOf.get(id) ?? []).map((c) => tables.get(c.source_table_id)?.source_system_id).filter((s): s is Uuid => !!s))]);
    for (const n of names) offer("mapping.system", foldText(n), n);
    return { system: names.map(foldText), status: x.status };
  };
  const feedRows = (attributeId: Uuid) =>
    l.feedsOf(attributeId).map((f) => {
      const names = systemNames(lineage.index.systemsOf({ kind: "feed", id: f.id }));
      for (const n of names) offer("mapping.system", foldText(n), n);
      return { system: names.map(foldText), status: f.status ?? (f.approved ? "approved" : "review") };
    });
  const ofAttribute = (id: Uuid) => [...(l.mappingsOfAttribute.get(id) ?? []).map((x) => mappingRow(x.id)), ...feedRows(id)];
  const ofEntity = (id: Uuid) => (l.attributesOf.get(id) ?? []).flatMap((a) => ofAttribute(a.id));
  const personalData = personalDataRule(snapshot, lineage);
  /** An entity's (or several's) relationships, each by its other end: itself for a loop; both ends for one inside a concept. */
  const relationshipsOf = (entityIds: readonly Uuid[]) => {
    const own = new Set(entityIds);
    const out: { other: string }[] = [];
    for (const r of relationships) {
      const ends = [r.from_entity_id, r.to_entity_id];
      if (!ends.some((e) => own.has(e))) continue;
      const others = r.from_entity_id === r.to_entity_id ? [r.from_entity_id] : ends.filter((e) => !own.has(e));
      for (const end of others.length ? others : ends) {
        const name = entities.get(end)?.name;
        if (!name) continue;
        offer("relationship.other", foldText(name), name);
        out.push({ other: foldText(name) });
      }
    }
    return out;
  };
  for (const r of requirements.values()) offer("requirement.name", foldText(r.key), `${r.key} ${r.name}`);

  const out = new Map<string, ItemLayers>();
  for (const item of items) {
    const target = lineage.target(item);
    const kind = item.kind;
    const entityIds = ENTITY_KINDS.has(kind) && target ? [target.id] : kind === "concept" ? (conceptEntities.get(item.id) ?? []) : ATTRIBUTE_KINDS.has(kind) && target ? [l.attribute.get(target.id)?.entity_id].filter((x): x is Uuid => !!x) : [];
    let mapping: ItemLayers["mapping"] = null;
    if (MAPPING_KINDS.has(kind) && target) {
      if (target.kind === "attribute") mapping = ofAttribute(target.id);
      else if (target.kind === "entity") mapping = ofEntity(target.id);
      else if (kind === "concept") mapping = entityIds.flatMap(ofEntity);
      else if (kind === "source_column") mapping = (l.mappingsOfColumn.get(item.id) ?? []).map((x) => mappingRow(x.id));
      else if (kind === "source_table") mapping = [...new Set((l.columnsOf.get(item.id) ?? []).flatMap((c) => (l.mappingsOfColumn.get(c.id) ?? []).map((x) => x.id)))].map(mappingRow);
    }
    const requirement: ItemLayers["requirement"] =
      target && !NO_REQUIREMENTS.has(kind)
        ? lineage.index.requirementsOf(target).map((id) => {
            const r = requirements.get(id)!;
            return { kind: r.kind, status: r.status, priority: r.priority, name: foldText(r.key) };
          })
        : null;
    const relationship: ItemLayers["relationship"] = RELATIONSHIP_KINDS.has(kind) && entityIds.length ? relationshipsOf(entityIds) : null;
    const definition = DEFINED_KINDS.has(kind) ? !!item.definition?.trim() : null;
    // slice 42 (C7 a): S40-04's rule, moved unchanged into one function the entry asks too
    const pii = personalData(item);
    // slice 44: the effective roles
    const people = item.people ? [...(item.people.owner ? [{ role: "owner" }] : []), ...(item.people.steward ? [{ role: "steward" }] : [])] : null;
    // slice 45: an entry exists while it holds something (an empty save removes it), so the mark "Catalog" says it
    const entry = entryTargetOf(item, target) ? item.marks.some((x) => x.t === "catalog") : null;
    out.set(`${item.workspaceId}:${item.kind}:${item.id}`, { mapping, requirement, relationship, definition, pii, people, entry });
  }
  return out;
}

/** Whether a condition holds for an item; false where its layer does not apply to the item's kind (§ 2.6). */
export function conditionHolds(layers: ItemLayers | undefined, c: Condition): boolean {
  if (!layers) return false;
  if (c.layer === "definition" || c.layer === "pii" || c.layer === "entry") {
    const v = layers[c.layer];
    return v === null ? false : v === c.has;
  }
  const rows = layers[c.layer] as readonly Record<string, unknown>[] | null;
  if (rows === null) return false;
  const matching = c.field ? rows.filter((r) => {
    const v = r[c.field!];
    return Array.isArray(v) ? v.some((x) => c.values.includes(x as string)) : c.values.includes(v as string);
  }) : rows;
  return c.has ? matching.length > 0 : matching.length === 0;
}

/** A value's words: a fixed one's, else what the scope calls it. */
const valueWords = (c: Condition, v: string, options: ConditionOptions): string =>
  FIXED[`${c.layer}.${c.field}`]?.[v] ?? options.get(`${c.layer}.${c.field}`)?.get(v) ?? v;

/** The kept conditions: values no item in scope has dropped, and a condition whose every value went (C7). */
export function keptConditions(tokens: readonly string[], options: ConditionOptions): Condition[] {
  const out: Condition[] = [];
  for (const t of tokens) {
    const c = parseCondition(t);
    if (!c) continue;
    if (!c.field || !NAMED.has(`${c.layer}.${c.field}`)) {
      out.push(c);
      continue;
    }
    const known = options.get(`${c.layer}.${c.field}`);
    const values = c.values.filter((v) => known?.has(v));
    if (values.length) out.push({ ...c, values });
  }
  return out;
}

/** Slice 44: a people condition's words: "owner", "steward" or "owner or steward" by the roles it asks. */
const peopleWords = (c: Condition): string => (c.field && c.values.length === 1 ? (c.values[0] === "owner" ? "owner" : "steward") : "owner or steward");

/** "Has no requirement or rule: kind Data quality rule" (the prototype's `condLabel`); slice 44: "Has no owner". */
export function conditionLabel(c: Condition, options: ConditionOptions): string {
  if (c.layer === "people") return `${c.has ? "Has" : "Has no"} ${peopleWords(c)}`;
  const layer = layerOf(c.layer)!;
  const head = `${c.has ? "Has" : "Has no"} ${layer.label.toLowerCase()}`;
  if (!c.field) return head;
  const field = layer.fields.find((f) => f.key === c.field)!.label.toLowerCase();
  return `${head}: ${field} ${c.values.map((v) => valueWords(c, v, options)).join(", ")}`;
}

/** The dialog's values for a field: the fixed ones, or the names in scope, by their words. */
export function conditionOptionsFor(layer: ConditionLayer, field: string, options: ConditionOptions): ConditionOption[] {
  const fixed = FIXED[`${layer}.${field}`];
  if (fixed) return Object.entries(fixed).map(([value, label]) => ({ value, label }));
  return [...(options.get(`${layer}.${field}`) ?? new Map<string, string>())].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label, "en", { numeric: true }));
}

// ---- the query line (the prototype's `queryLine`) ----

/** A value as the line writes it: bare when it is one word of letters, digits, `#`, `.` or `-`, else quoted. */
export const queryValue = (v: string): string => (/^[\w#.-]+$/u.test(v) ? v : JSON.stringify(v));
const oneOrIn = (name: string, vs: readonly string[]) => (vs.length === 1 ? `${name} = ${queryValue(vs[0]!)}` : `${name} in (${vs.map(queryValue).join(", ")})`);

const QUERY_LAYER: Readonly<Record<ConditionLayer, string>> = {
  mapping: "mapping",
  requirement: "requirement",
  relationship: "relationship",
  definition: "definition",
  pii: "personal data",
  people: "owner or steward",
  entry: "catalog entry",
};
/** A facet's name in the query line (slice 44: "owner or steward = …"). */
const QUERY_FACET: Readonly<Record<string, string>> = { class: "class", tag: "tag", owner: "owner or steward", comp: "completeness" };

/** The whole filter as one readable line; empty when nothing is set. */
export function queryLine(o: {
  readonly kind: string | null;
  readonly q: string;
  readonly workspace: string | null;
  readonly facets: readonly (FilterLabel & { readonly facet: string })[];
  readonly conditions: readonly Condition[];
  readonly options: ConditionOptions;
}): string {
  const parts: string[] = [];
  if (o.kind) parts.push(`kind = ${queryValue(o.kind)}`);
  if (o.q.trim()) parts.push(`text ~ ${JSON.stringify(o.q.trim())}`);
  if (o.workspace) parts.push(`workspace = ${queryValue(o.workspace)}`);
  const byFacet = new Map<string, string[]>();
  for (const f of o.facets) {
    if (f.facet === "gap") continue;
    (byFacet.get(f.facet) ?? byFacet.set(f.facet, []).get(f.facet)!).push(f.text);
  }
  for (const [facet, vs] of byFacet) parts.push(oneOrIn(QUERY_FACET[facet] ?? facet, vs));
  for (const f of o.facets) if (f.facet === "gap") parts.push(f.token === "gap:nodef" ? "has no definition" : `is ${GAP_WORDS.unmapped!.toLowerCase()}`);
  for (const c of o.conditions) {
    if (c.layer === "people") {
      parts.push(`${c.has ? "has" : "has no"} ${peopleWords(c)}`);
      continue;
    }
    const head = `${c.has ? "has" : "has no"} ${QUERY_LAYER[c.layer]}`;
    if (!c.field) {
      parts.push(head);
      continue;
    }
    const field = layerOf(c.layer)!.fields.find((f) => f.key === c.field)!.label.toLowerCase();
    parts.push(`${head}(${oneOrIn(field, c.values.map((v) => valueWords(c, v, o.options)))})`);
  }
  return parts.join(" AND ");
}
