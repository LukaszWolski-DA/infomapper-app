// Who answers for an item (slice 44, S44-01, S44-02; A3.3, A3.4, A7.2, A8; step 1's Q4): an owner and a data steward,
// free text set on a catalog entry, inherited along two chains (source system → table → column, entity → attribute),
// computed on read from one workspace's snapshot and its entries, never copied. Pure. The drawer, the dialog's
// placeholders, the results, the facet, the condition and Markdown read this one function.
//
// - **Where each comes from:** "here" (the item's own entry), "parent" (the nearest parent whose entry sets it, each role
//   on its own), "model" (a requirement's owner, `requirement.owner_name`, A3.4), "target" (a mapping shows its target
//   attribute's, whatever that one's own source).
// - **The kinds** (`peopleKindOf`): a source system, table and column, an entity and an attribute set both; a requirement
//   its steward only (its owner is the model's; its steward is never inherited, A7.2); InfoCube's fact, dimension, measure
//   and key through the entity or attribute behind them (C1 a), so a measure inherits from its fact's entity; a mapping
//   none of its own (it shows its target's); a concept, a relationship, a classification, a stereotype and a dimensional
//   mapping have no Responsibility at all (R5 a).
// - **Names** are text only (A8): folded inner white space, at most 80 characters; a typed name that equals a known one by
//   the tags' folding (`foldText`: letter case and accents) takes the known spelling (R2 b).

import type { Uuid } from "@/domain/ids";
import type { LineageTarget } from "@/domain/model/lineage";
import type { WorkspaceSnapshot } from "@/domain/model/workspace-model";
import type { ModuleTable } from "@/domain/types";
import { entryTargetOf, type EntryTarget } from "./entry";
import { hasResponsibility, type PeopleKind } from "./people";
import { ENTRY_ITEM_COLUMNS, type CatalogEntry } from "./types";

export type ResponsibilityRole = "owner" | "steward";
export const RESPONSIBILITY_ROLES: readonly ResponsibilityRole[] = ["owner", "steward"];
export type ResponsibilityFrom = "here" | "parent" | "model" | "target";

/** An item a value comes from, by its entry's place (the catalog's item is found by it) and its name. */
export interface ResponsibilitySource {
  readonly place: EntryTarget;
  readonly name: string;
}

/** One role's effective value: the text, or null when nothing sets it ("Not set"). */
export interface RoleValue {
  readonly text: string | null;
  /** Null when not set. */
  readonly from: ResponsibilityFrom | null;
  /** The parent or target it comes from ("parent", "target"); null otherwise. */
  readonly source: ResponsibilitySource | null;
}

/** An item's Responsibility. */
export interface Responsibility {
  readonly owner: RoleValue;
  readonly steward: RoleValue;
  /** What the item may set of its own (`peopleKindOf`). */
  readonly sets: PeopleKind;
  /** The item's own parent (the dialog's "Empty: inherit from {parent}"); null without one. */
  readonly parent: ResponsibilitySource | null;
  /** What each role would be without the item's own value (the dialog's placeholder): from the parents only. */
  readonly inherited: { readonly owner: RoleValue; readonly steward: RoleValue };
}

const NOT_SET: RoleValue = { text: null, from: null, source: null };

const placeKey = (p: EntryTarget) => `${p.column}:${p.id}`;

/** One workspace's Responsibility, built once: `of(item, target)` per item (the target: a module kind's lineage target). */
export interface ResponsibilityIndex {
  of(item: { readonly kind: string; readonly id: Uuid }, target: LineageTarget | null): Responsibility | null;
}

export function responsibilityIndex(snapshot: WorkspaceSnapshot<ModuleTable>, entries: readonly CatalogEntry[]): ResponsibilityIndex {
  const m = snapshot.model;
  const byPlace = new Map<string, CatalogEntry>();
  for (const e of entries) {
    if (e.deleted_at !== null) continue;
    const column = ENTRY_ITEM_COLUMNS.find((c) => e[c] !== null);
    if (column) byPlace.set(`${column}:${e[column]}`, e);
  }
  const entities = new Map(m.entities.map((e) => [e.id, e]));
  const attributes = new Map(m.attributes.map((a) => [a.id, a]));
  const systems = new Map(m.sourceSystems.map((s) => [s.id, s]));
  const tables = new Map(m.sourceTables.map((t) => [t.id, t]));
  const columns = new Map(m.sourceColumns.map((c) => [c.id, c]));
  const mappings = new Map(m.mappings.map((x) => [x.id, x]));
  const requirements = new Map(snapshot.requirements.map((r) => [r.id, r]));

  const attributeName = (id: Uuid): string => {
    const a = attributes.get(id);
    const e = a && entities.get(a.entity_id);
    return a ? (e ? `${e.name}.${a.name}` : a.name) : "";
  };
  /** The place's own parent in its chain, with its name. */
  const parentOf = (p: EntryTarget): ResponsibilitySource | null => {
    if (p.column === "attribute_id") {
      const e = entities.get(attributes.get(p.id)?.entity_id ?? "");
      return e ? { place: { column: "entity_id", id: e.id }, name: e.name } : null;
    }
    if (p.column === "source_column_id") {
      const t = tables.get(columns.get(p.id)?.source_table_id ?? "");
      return t ? { place: { column: "source_table_id", id: t.id }, name: t.name } : null;
    }
    if (p.column === "source_table_id") {
      const s = systems.get(tables.get(p.id)?.source_system_id ?? "");
      return s ? { place: { column: "source_system_id", id: s.id }, name: s.name } : null;
    }
    return null;
  };
  const own = (p: EntryTarget, role: ResponsibilityRole): string | null => {
    const e = byPlace.get(placeKey(p));
    return (role === "owner" ? e?.owner_text : e?.steward_text) ?? null;
  };
  /** The nearest parent setting the role (at most two steps up). */
  const fromParents = (p: EntryTarget, role: ResponsibilityRole): RoleValue => {
    for (let q = parentOf(p); q; q = parentOf(q.place)) {
      const text = own(q.place, role);
      if (text) return { text, from: "parent", source: q };
    }
    return NOT_SET;
  };
  /** The role as an item at a place that sets it shows it. */
  const effective = (p: EntryTarget, role: ResponsibilityRole): RoleValue => {
    const text = own(p, role);
    return text ? { text, from: "here", source: null } : fromParents(p, role);
  };

  return {
    of(item, target) {
      const place = entryTargetOf(item, target);
      if (!place || !hasResponsibility(place)) return null;
      if (place.column === "mapping_id") {
        // a mapping shows its target attribute's, read only (A7.2)
        const a = mappings.get(place.id)?.attribute_id;
        const source: ResponsibilitySource | null = a && attributes.has(a) ? { place: { column: "attribute_id", id: a }, name: attributeName(a) } : null;
        const of = (role: ResponsibilityRole): RoleValue => {
          if (!source) return NOT_SET;
          const v = effective(source.place, role);
          return v.text ? { text: v.text, from: "target", source } : NOT_SET;
        };
        return { owner: of("owner"), steward: of("steward"), sets: "none", parent: null, inherited: { owner: NOT_SET, steward: NOT_SET } };
      }
      if (place.column === "requirement_id") {
        // A3.4: the owner is the model's; A7.2: the steward is set directly, never inherited
        const ownerName = requirements.get(place.id)?.owner_name?.trim() || null;
        const steward = own(place, "steward");
        return {
          owner: ownerName ? { text: ownerName, from: "model", source: null } : NOT_SET,
          steward: steward ? { text: steward, from: "here", source: null } : NOT_SET,
          sets: "steward",
          parent: null,
          inherited: { owner: NOT_SET, steward: NOT_SET },
        };
      }
      return {
        owner: effective(place, "owner"),
        steward: effective(place, "steward"),
        sets: "both",
        parent: parentOf(place),
        inherited: { owner: fromParents(place, "owner"), steward: fromParents(place, "steward") },
      };
    },
  };
}
