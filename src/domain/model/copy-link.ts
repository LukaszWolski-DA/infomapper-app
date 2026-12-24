// «Link as a copy of…» (slice 67, D-113): the primary keys an existing foreign key may stand for, what linking it to one
// changes, and every text of the dialog and of its refusals. Pure: the dialog and the command (`linkAsCopy`) read the same
// rules. The primary key's own rule («never empty») has its text here too.

import type { Uuid } from "../ids";
import type { Attribute, Entity, Relationship } from "../types";
import { keysOfCopy, leadsTo, namedList } from "./copies";
import { oneAndMany } from "./checks";
import { formatAttributeType } from "./type-check";

/** A primary key's «Can be empty»: the refusal, and the reason under the panel's flags. */
export const NEVER_EMPTY = "A primary key can never be empty.";
/** Under the flags of an older key whose box is still on (D-S1). */
export const NEVER_EMPTY_YET = "A primary key can never be empty: turn “Can be empty” off.";

export const LINK_TEXTS = {
  button: "Link as a copy of…",
  title: (attribute: string) => `Link ${attribute} as a copy of…`,
  intro: "It keeps its name, definition, mappings and requirements. From then on it follows the key's data type and Personal data.",
  search: "Search primary keys…",
  related: "Keys of related entities",
  others: "Other primary keys",
  noneRelated: "No related entity has a primary key.",
  noMatch: "No primary key matches.",
  none: "There is no other primary key to link to.",
  choose: "Choose the key it stands for.",
  same: "Data type and Personal data are the same: nothing changes.",
  type: (from: string, to: string) => `Data type: ${from} → ${to}`,
  personal: (from: boolean, to: boolean) => `Personal data: ${from ? "yes" : "no"} → ${to ? "yes" : "no"}`,
  copies: (paths: readonly string[]) => `${paths.length === 1 ? "This copy changes" : "These copies change"} with it: ${namedList(paths)}`,
  unrelated: (entity: string, other: string) => `${entity} and ${other} are not related. Model checks will ask for a relationship.`,
  cancel: "Cancel",
  link: "Link",
  linked: (attribute: string, key: string) => `${attribute} is now a copy of ${key}`,
  // refusals
  keyGone: "That primary key no longer exists. Choose another.",
  keyChanged: (key: string) => `${key} changed meanwhile. Check what changes and link again.`,
  itself: "An attribute cannot be a copy of itself.",
  circle: (key: string, attribute: string) => `${key} is itself a copy of ${attribute}, directly or through others.`,
  otherLevel: "A key can be linked within one level only.",
  logicalOnly: "Only a foreign key of the logical model can be linked.",
  notForeign: "Only a foreign key can be linked. Mark it as a foreign key first.",
  copyAlready: "This attribute is a copy already. Use “Stop following” first.",
} as const;

export interface LinkModel {
  readonly entities: readonly Entity[];
  readonly attributes: readonly Attribute[];
  readonly relationships: readonly Relationship[];
}
export interface LinkKey {
  readonly key: Attribute;
  readonly entity: Entity;
}
export interface LinkChoices {
  /** Keys of entities related to the attribute's; first those on the one side of a relationship to it. */
  readonly related: readonly LinkKey[];
  readonly others: readonly LinkKey[];
}

/**
 * The logical primary keys an attribute may be linked to: never itself, nor one that leads back to it. By entity name, then
 * the keys' order. Its own entity counts as related when it is related to itself.
 */
export function linkChoices(attribute: Attribute, model: LinkModel): LinkChoices {
  const live = new Map(model.attributes.filter((a) => a.deleted_at === null).map((a) => [a.id, a]));
  const entities = new Map(model.entities.filter((e) => e.deleted_at === null && e.model_level === "logical").map((e) => [e.id, e]));
  const own = attribute.entity_id;
  const near = new Set<Uuid>(), ones = new Set<Uuid>();
  for (const r of model.relationships) {
    if (r.deleted_at !== null || (r.from_entity_id !== own && r.to_entity_id !== own)) continue;
    near.add(r.from_entity_id === own ? r.to_entity_id : r.from_entity_id);
    const ends = oneAndMany(r);
    if (ends?.many === own) ones.add(ends.one);
  }
  const all: LinkKey[] = [];
  for (const key of live.values()) {
    const entity = entities.get(key.entity_id);
    if (entity && key.is_primary_key && !leadsTo(key, attribute.id, (id) => live.get(id))) all.push({ key, entity });
  }
  all.sort((x, y) => x.entity.name.localeCompare(y.entity.name) || x.entity.id.localeCompare(y.entity.id) || x.key.sort_order - y.key.sort_order);
  const related = all.filter((k) => near.has(k.entity.id));
  return {
    related: [...related.filter((k) => ones.has(k.entity.id)), ...related.filter((k) => !ones.has(k.entity.id))],
    others: all.filter((k) => !near.has(k.entity.id)),
  };
}

/** What linking changes on the attribute, in words, from what to what; empty when nothing does. */
export function linkChanges(attribute: Attribute, key: Attribute): string[] {
  const from = formatAttributeType(attribute), to = formatAttributeType(key);
  return [...(from === to ? [] : [LINK_TEXTS.type(from, to)]), ...(attribute.is_pii === key.is_pii ? [] : [LINK_TEXTS.personal(attribute.is_pii, key.is_pii)])];
}

/**
 * Whether Model checks will ask for a relationship once the attribute is linked to the key («Keys copied without a
 * relationship»): no primary key on the chain is the attribute's own entity's or a related one's.
 */
export function linkUnrelated(attribute: Attribute, key: Attribute, model: LinkModel): boolean {
  const live = new Map(model.attributes.filter((a) => a.deleted_at === null).map((a) => [a.id, a]));
  const keys = [key, ...keysOfCopy(key, (id) => live.get(id))];
  const own = attribute.entity_id;
  const near = new Set<Uuid>([own]);
  for (const r of model.relationships) {
    if (r.deleted_at !== null) continue;
    if (r.from_entity_id === own) near.add(r.to_entity_id);
    if (r.to_entity_id === own) near.add(r.from_entity_id);
  }
  return !keys.some((k) => near.has(k.entity_id));
}
