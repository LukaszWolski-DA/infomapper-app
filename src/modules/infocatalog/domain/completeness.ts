// Completeness of an item's metadata (slice 45, S45-01; A7.4; the prototype's `compOf`, iteration 11): what a reader
// needs to trust an object, as checks per kind, each met or missing with where its gap is filled. Computed on read beside
// the people (AD-45), never stored; only for the five kinds (a logical entity, a logical attribute, a source table, a
// source column, a requirement). The catalog entry's description is an extra and not counted (A7.4), but it fills a
// table's or a column's Description. Pure.
//
// - **Definition:** the model's definition is not empty.
// - **Description** (a table, a column; step 1's Q-A, answer a): the import's comment, the modeller's note (slice 7c moved
//   hand-typed comments there) or the catalog entry's description.
// - **Owner, Data steward:** the effective value, own or inherited (`CatalogItem.people`, AD-45's index).
// - **Fed** (an attribute): slice 40's rule for the gap "Not mapped" (any mapping or feed, any status, or a calculation
//   of them, D-73). **Every attribute fed** (an entity): every attribute fed; met by an entity without attributes.
// - **Personal data covered by a rule** (an attribute with Personal data; Q-B, answer a): a Data quality rule among the
//   attribute's requirements by scope (D-31: direct, its entity's, its mappings'), slice 40's condition's answer.
// - **Used by the model** (a table): a column read by a live mapping. **Used, or marked not needed** (a column): read by
//   a live mapping, marked Not needed, or retired (gone from the source; nothing in InfoMapper fixes it).
// - **Traced to the model** (a requirement): at least one live link.

import type { CatalogItem } from "@/domain/catalog/items";
import type { Uuid } from "@/domain/ids";
import { countsAsMapped, derivationIndex } from "@/domain/model/derivations";
import type { LineageIndex } from "@/domain/model/lineage";
import type { ModelLookup } from "@/domain/model/requirements";
import type { WorkspaceSnapshot } from "@/domain/model/workspace-model";
import type { ModuleTable } from "@/domain/types";
import type { CatalogEntry } from "./types";

/** The kinds with completeness (A7.4). */
export const COMPLETENESS_KINDS: ReadonlySet<string> = new Set(["entity", "attribute", "source_table", "source_column", "requirement"]);

export type CheckKey = "definition" | "description" | "owner" | "steward" | "fed" | "allFed" | "rule" | "used" | "traced";

export interface CompletenessCheck {
  readonly key: CheckKey;
  /** What is checked ("Definition", "Fed (mapped or calculated)"; an entity's unfed attributes counted when missing). */
  readonly label: string;
  readonly met: boolean;
  /** Where a gap is filled ("InfoMapper", "the catalog entry, or its table or system"). */
  readonly fix: string;
}

export interface Completeness {
  readonly checks: readonly CompletenessCheck[];
  readonly met: number;
  readonly total: number;
}

/** The checks' words: the prototype's labels, the PRD's hints without "or a proposal" (step 1's P1.1). */
export const COMPLETENESS_TEXTS = {
  title: "Completeness",
  note: "of the metadata",
  definition: "Definition",
  description: "Description",
  owner: "Owner",
  steward: "Data steward",
  fed: "Fed (mapped or calculated)",
  allFed: "Every attribute fed",
  rule: "Personal data covered by a rule",
  usedTable: "Used by the model",
  usedColumn: "Used, or marked not needed",
  traced: "Traced to the model",
  fixInfoMapper: "InfoMapper",
  fixDescription: "the import’s comment, or the catalog entry",
  fixEntry: "the catalog entry",
  fixEntryEntity: "the catalog entry, or its entity",
  fixEntrySystem: "the catalog entry, or its system",
  fixEntryTable: "the catalog entry, or its table or system",
  fixRequirementOwner: "InfoMapper, on the requirement",
  fixFed: "InfoMapper: a mapping or a calculation",
  fixAllFed: "InfoMapper: map or calculate them",
  fixRule: "InfoMapper: link a data quality rule",
  fixUsedTable: "InfoMapper: a mapping",
  fixUsedColumn: "InfoMapper: a mapping, or Not needed",
  fixTraced: "InfoMapper: link it to the model",
} as const;

const T = COMPLETENESS_TEXTS;

/** "{n} attribute(s) not fed": an entity's check when it is missing. */
export const notFedText = (n: number): string => `${n.toLocaleString("en")} ${n === 1 ? "attribute" : "attributes"} not fed`;

/** "{met} of {total} filled". */
export const filledText = (c: Pick<Completeness, "met" | "total">): string => `${c.met} of ${c.total} filled`;

/** The meter's title: "Completeness of the metadata: 4 of 5 filled; missing: Data steward". */
export function meterTitle(c: Completeness): string {
  const missing = c.checks.filter((x) => !x.met).map((x) => x.label);
  return `Completeness of the metadata: ${filledText(c)}${missing.length ? `; missing: ${missing.join(", ")}` : ""}`;
}

/** What completeness reads of one workspace's lineage (`catalogLineage`). */
export interface CompletenessLineage {
  readonly index: LineageIndex;
  readonly lookup: ModelLookup;
}

const has = (s: string | null | undefined) => !!s?.trim();

/**
 * The completeness of one workspace's items (from `workspaceCatalogItems`: their `people` and `definition` read), or
 * null for a kind without (and for an item the model no longer holds).
 */
export function completenessIndex(snapshot: WorkspaceSnapshot<ModuleTable>, lineage: CompletenessLineage, entries: readonly CatalogEntry[]): (item: CatalogItem) => Completeness | null {
  const m = snapshot.model;
  const l = lineage.lookup;
  // the one rule for "mapped" or "fed" (D-73 through a calculation), as slice 40's gap "Not mapped"
  const fed = countsAsMapped(derivationIndex(m.attributes, m.attributeInputs), (id) => (l.mappingsOfAttribute.get(id)?.length ?? 0) > 0 || l.feedsOf(id).length > 0);
  const fedMemo = new Map<Uuid, boolean>();
  const isFed = (id: Uuid) => fedMemo.get(id) ?? (fedMemo.set(id, fed(id)), fedMemo.get(id)!);
  const described = new Set<Uuid>();
  for (const e of entries) if (e.deleted_at === null && has(e.description)) for (const id of [e.source_table_id, e.source_column_id]) if (id) described.add(id);
  const tables = new Map(m.sourceTables.filter((t) => t.deleted_at === null).map((t) => [t.id, t]));
  const columns = new Map(m.sourceColumns.filter((c) => c.deleted_at === null).map((c) => [c.id, c]));
  const traced = new Set(snapshot.requirementLinks.map((k) => k.requirement_id));
  const dqRules = new Set(snapshot.requirements.filter((r) => r.deleted_at === null && r.kind === "dq_rule").map((r) => r.id));
  const read = (c: Uuid) => (l.mappingsOfColumn.get(c)?.length ?? 0) > 0;

  return (item) => {
    if (!COMPLETENESS_KINDS.has(item.kind)) return null;
    const checks: CompletenessCheck[] = [];
    const add = (key: CheckKey, label: string, met: boolean, fix: string) => checks.push({ key, label, met, fix });
    const owner = !!item.people?.owner;
    const steward = !!item.people?.steward;
    switch (item.kind) {
      case "entity": {
        if (!l.entities.has(item.id)) return null;
        const unfed = (l.attributesOf.get(item.id) ?? []).filter((a) => !isFed(a.id)).length;
        add("definition", T.definition, has(item.definition), T.fixInfoMapper);
        add("owner", T.owner, owner, T.fixEntry);
        add("steward", T.steward, steward, T.fixEntry);
        add("allFed", unfed ? notFedText(unfed) : T.allFed, !unfed, T.fixAllFed);
        break;
      }
      case "attribute": {
        const a = l.attribute.get(item.id);
        if (!a) return null;
        add("definition", T.definition, has(item.definition), T.fixInfoMapper);
        add("fed", T.fed, isFed(a.id), T.fixFed);
        add("owner", T.owner, owner, T.fixEntryEntity);
        add("steward", T.steward, steward, T.fixEntryEntity);
        if (a.is_pii) add("rule", T.rule, lineage.index.requirementsOf({ kind: "attribute", id: a.id }).some((r) => dqRules.has(r)), T.fixRule);
        break;
      }
      case "source_table": {
        const t = tables.get(item.id);
        if (!t) return null;
        add("description", T.description, has(t.comment) || has(t.note_text) || described.has(t.id), T.fixDescription);
        add("owner", T.owner, owner, T.fixEntrySystem);
        add("steward", T.steward, steward, T.fixEntrySystem);
        add("used", T.usedTable, (l.columnsOf.get(t.id) ?? []).some((c) => read(c.id)), T.fixUsedTable);
        break;
      }
      case "source_column": {
        const c = columns.get(item.id);
        if (!c) return null;
        add("description", T.description, has(c.comment) || has(c.note_text) || described.has(c.id), T.fixDescription);
        add("owner", T.owner, owner, T.fixEntryTable);
        add("steward", T.steward, steward, T.fixEntryTable);
        add("used", T.usedColumn, read(c.id) || c.not_needed || c.retired_since !== null, T.fixUsedColumn);
        break;
      }
      case "requirement":
        add("owner", T.owner, owner, T.fixRequirementOwner);
        add("steward", T.steward, steward, T.fixEntry);
        add("traced", T.traced, traced.has(item.id), T.fixTraced);
        break;
    }
    return { checks, met: checks.filter((c) => c.met).length, total: checks.length };
  };
}

/** The facet Completeness's value of a result (S45-02). */
export type CompletenessBand = "complete" | "missing1" | "missing2";
export const bandOf = (c: Completeness): CompletenessBand => (c.met === c.total ? "complete" : c.total - c.met === 1 ? "missing1" : "missing2");
export const BAND_WORDS: Readonly<Record<CompletenessBand, string>> = { complete: "Complete", missing1: "Missing 1", missing2: "Missing 2 or more" };
