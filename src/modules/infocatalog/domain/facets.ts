// The facet filters (slice 40, S40-03; acceptance C6, C7, § 2.7 to § 2.10; the prototype's `FACETS`, `fv`, `fOk`,
// `passF` and `facetCounts`, without the catalog's own flags; slice 44 added Owner or steward, slice 45 Tag and
// Completeness). Pure.
//
// - **The four facets:** Classification (a source table's or column's classifications; built-in ones by code, own ones
//   by name), Status (mappings, dimensional mappings and requirements by their status; source columns Missing and
//   Retired), System (a table's or a column's own; through the lineage's sources for the rest, `systemsOf`), Gaps ("No
//   definition" for the kinds whose definition the modeller writes, C6; "Not mapped": an attribute that does not count
//   as mapped or fed by the one rule, a column no mapping reads, not marked "not needed" and not retired).
// - **A value is a token** (C7): what the person sees, folded, never an id, so a link works across workspaces:
//   `class:PII`, `class:~{folded name}`, `status:mapping.review`, `system:{folded name}`, `gap:nodef`. The address
//   holds the tokens; a malformed one is dropped when it is read, one no item in scope has is dropped from the answer.
// - **Matching:** several values of one facet, any; different facets, all. A facet's counts take every other facet, the
//   text, the kind tab and the scope, each item once per value.

import type { CatalogItem } from "@/domain/catalog/items";
import { foldText } from "@/domain/catalog/fold";
import type { Uuid } from "@/domain/ids";
import { classificationIndex, isBuiltin } from "@/domain/model/classifications";
import { countsAsMapped, derivationIndex } from "@/domain/model/derivations";
import type { LineageIndex, LineageTarget } from "@/domain/model/lineage";
import type { ModelLookup } from "@/domain/model/requirements";
import { STATUS_NAMES } from "@/domain/model/requirements";
import type { WorkspaceSnapshot } from "@/domain/model/workspace-model";
import type { ModuleTable } from "@/domain/types";
import { bandOf, BAND_WORDS, type Completeness } from "./completeness";

export type FacetKey = "class" | "tag" | "status" | "system" | "owner" | "comp" | "gap";
export const FACETS: readonly { key: FacetKey; label: string; order?: readonly string[] }[] = [
  { key: "class", label: "Classification" },
  // slice 45 (S45-03, A7.1): the catalog's tags of the items in scope, a group of their own after the classifications
  { key: "tag", label: "Tag" },
  { key: "status", label: "Status" },
  { key: "system", label: "System" },
  // slice 44 (S44-04): every effective owner and steward, own and inherited, together; grouped by folding (R2 b)
  { key: "owner", label: "Owner or steward" },
  // slice 45 (S45-02): the five kinds' completeness, its values in their own order (never by count)
  { key: "comp", label: "Completeness", order: ["comp:complete", "comp:missing1", "comp:missing2"] },
  { key: "gap", label: "Gaps" },
];

/** At most this many facet values in a state (§ 5); more are dropped. */
export const FILTERS_MAX = 20;
/** A value's longest text: a name may be long (S40-03's long names); the search field's own limit. */
const VALUE_MAX = 200;

/** One facet value of an item. */
export interface FacetValue {
  readonly token: string;
  /** Its words in the chip's list ("Personal data (PII)", "In review"). */
  readonly label: string;
  /** Status only: what the status is of ("Mappings", "Requirements", "Dimensional mappings", "Source columns"). */
  readonly group?: string;
}

const MAPPING_WORDS: Readonly<Record<string, string>> = { draft: "Draft", review: "In review", approved: "Approved" };
const STATUS_GROUPS: Readonly<Record<string, { group: string; words: Readonly<Record<string, string>> }>> = {
  mapping: { group: "Mappings", words: MAPPING_WORDS },
  cube_mapping: { group: "Dimensional mappings", words: MAPPING_WORDS },
  requirement: { group: "Requirements", words: STATUS_NAMES },
  column: { group: "Source columns", words: { missing: "Missing", retired: "Retired" } },
};
export const GAP_WORDS: Readonly<Record<string, string>> = { nodef: "No definition", unmapped: "Not mapped" };

/** C6: the kinds whose definition the modeller writes. */
const DEFINED_KINDS: ReadonlySet<string> = new Set(["concept", "entity", "attribute", "relationship", "requirement", "classification", "stereotype", "fact", "dimension", "measure", "key"]);

/** A facet's key from a token. */
export const facetOf = (token: string): FacetKey => token.slice(0, token.indexOf(":")) as FacetKey;

/** A token read from the address, normalised, or null when it is not one (C7: dropped, never an error). */
export function parseFilter(raw: string): string | null {
  const at = raw.indexOf(":");
  if (at < 0) return null;
  const key = raw.slice(0, at);
  const value = raw.slice(at + 1);
  if (!value || value.length > VALUE_MAX + 1) return null;
  switch (key) {
    case "class":
      if (/^[A-Z][A-Z0-9_]{0,19}$/.test(value)) return raw;
      if (value.startsWith("~") && value.length > 1) return `class:~${foldText(value.slice(1)).trim()}`;
      return null;
    case "status": {
      const [of, status] = value.split(".");
      return of && status && STATUS_GROUPS[of]?.words[status] ? raw : null;
    }
    case "system":
    case "tag":
    case "owner": {
      const v = foldText(value).trim();
      return v ? `${key}:${v}` : null;
    }
    case "gap":
      return GAP_WORDS[value] ? raw : null;
    case "comp":
      return value in BAND_WORDS ? raw : null;
    default:
      return null;
  }
}

/** The tokens of an address, each once, the first `FILTERS_MAX`. */
export function filtersOf(raw: readonly string[]): string[] {
  const out: string[] = [];
  for (const r of raw) {
    const t = parseFilter(r);
    if (t && !out.includes(t) && out.length < FILTERS_MAX) out.push(t);
  }
  return out;
}

/** What the facets read of one workspace's lineage. */
export interface FacetLineage {
  readonly index: LineageIndex;
  readonly lookup: ModelLookup;
  readonly target: (item: CatalogItem) => LineageTarget | null;
}

export const itemKey = (item: Pick<CatalogItem, "workspaceId" | "kind" | "id">): string => `${item.workspaceId}:${item.kind}:${item.id}`;

/**
 * Every item's facet values in one workspace; slice 45: `completeness` gives the five kinds' (`completenessIndex`),
 * none without it.
 */
export function workspaceFacetValues(
  snapshot: WorkspaceSnapshot<ModuleTable>,
  items: readonly CatalogItem[],
  lineage: FacetLineage,
  completeness?: (item: CatalogItem) => Completeness | null,
): Map<string, FacetValue[]> {
  const m = snapshot.model;
  const classes = classificationIndex(m.classifications, m.classificationLinks);
  const systems = new Map(m.sourceSystems.map((s) => [s.id, s.name]));
  const l = lineage.lookup;
  const derivations = derivationIndex(m.attributes, m.attributeInputs);
  // the one rule for "mapped" or "fed" (CLAUDE.md, Derivations, F1): any mapping or feed, any status, or a calculation of them
  const mapped = countsAsMapped(derivations, (id) => (l.mappingsOfAttribute.get(id)?.length ?? 0) > 0 || l.feedsOf(id).length > 0);
  const attributeOf = (item: CatalogItem): Uuid | null => {
    if (item.kind === "attribute") return item.id;
    const t = lineage.target(item);
    return (item.kind === "measure" || item.kind === "key") && t?.kind === "attribute" ? t.id : null;
  };
  const out = new Map<string, FacetValue[]>();
  for (const item of items) {
    const values: FacetValue[] = [];
    // Classification: a table's or a column's (C3 of slice 39: only they carry them)
    if (item.kind === "source_table" || item.kind === "source_column")
      for (const c of classes.of(item.id)) {
        const own = !isBuiltin(c) || !c.code;
        const label = c.code && foldText(c.code) !== foldText(c.name) ? `${c.name} (${c.code})` : c.name;
        values.push({ token: own ? `class:~${foldText(c.name)}` : `class:${c.code}`, label });
      }
    // Tag (slice 45): the item's own entry's tags, never inherited, grouped by folding as the organization's tag list
    for (const tag of item.tags ?? []) {
      const token = `tag:${foldText(tag).trim()}`;
      if (!values.some((v) => v.token === token)) values.push({ token, label: `#${tag}` });
    }
    // Status
    for (const mark of item.marks) {
      const of = item.kind === "source_column" ? "column" : item.kind;
      const g = STATUS_GROUPS[of];
      if (!g) continue;
      const status = mark.t === "status" ? mark.status : of === "column" && (mark.t === "missing" || mark.t === "retired") ? mark.t : null;
      if (status && g.words[status]) values.push({ token: `status:${of}.${status}`, label: g.words[status]!, group: g.group });
    }
    // System, through the lineage's sources
    const target = lineage.target(item);
    if (target && item.kind !== "concept" && item.kind !== "requirement" && item.kind !== "relationship")
      for (const s of lineage.index.systemsOf(target)) {
        const name = systems.get(s);
        if (name) values.push({ token: `system:${foldText(name)}`, label: name });
      }
    // Owner or steward (slice 44): the item's effective names, each once
    if (item.people)
      for (const name of [item.people.owner, item.people.steward]) {
        if (!name) continue;
        const token = `owner:${foldText(name)}`;
        if (!values.some((v) => v.token === token)) values.push({ token, label: name });
      }
    // Completeness (slice 45)
    const comp = completeness?.(item);
    if (comp) {
      const band = bandOf(comp);
      values.push({ token: `comp:${band}`, label: BAND_WORDS[band] });
    }
    // Gaps
    if (DEFINED_KINDS.has(item.kind) && !item.definition?.trim()) values.push({ token: "gap:nodef", label: GAP_WORDS.nodef! });
    const attribute = attributeOf(item);
    if (attribute && l.attribute.has(attribute) && !mapped(attribute)) values.push({ token: "gap:unmapped", label: GAP_WORDS.unmapped! });
    if (item.kind === "source_column") {
      const c = l.column.get(item.id);
      if (c && !c.not_needed && c.retired_since === null && !(l.mappingsOfColumn.get(c.id)?.length)) values.push({ token: "gap:unmapped", label: GAP_WORDS.unmapped! });
    }
    if (values.length) out.set(itemKey(item), values);
  }
  return out;
}

/** One value in a facet's list. */
export interface FacetOption {
  readonly token: string;
  readonly label: string;
  readonly group?: string;
  /** Items with it that pass every other filter, the text, the kind tab and the scope. */
  readonly count: number;
  readonly selected: boolean;
}

export interface FacetView {
  readonly key: FacetKey;
  readonly label: string;
  /** By count, most first, then by label; a selected value with no item stays. */
  readonly options: readonly FacetOption[];
}

/** A selected value as the summary line says it ("In review mappings" for a status; else its label). */
export interface FilterLabel {
  readonly token: string;
  readonly text: string;
}

export interface FacetAnswer {
  /** The filters kept: those some item in scope has (C7). */
  readonly filters: readonly string[];
  readonly labels: readonly FilterLabel[];
  /** Whether an item passes every filter. */
  readonly keep: (item: CatalogItem) => boolean;
  readonly facets: readonly FacetView[];
}

/**
 * The facets over the items in scope: `values` from `workspaceFacetValues` for every item in scope (a filter no item has
 * is dropped), `candidates` the items the text and the kind tab keep (the prototype's `scored()` and `st.kind`).
 */
export function facetAnswer(values: ReadonlyMap<string, readonly FacetValue[]>, candidates: readonly CatalogItem[], asked: readonly string[]): FacetAnswer {
  const meta = new Map<string, FacetValue>();
  for (const xs of values.values()) for (const v of xs) if (!meta.has(v.token)) meta.set(v.token, v);
  const filters = asked.filter((t) => meta.has(t));
  const selected = new Map<FacetKey, Set<string>>();
  for (const t of filters) (selected.get(facetOf(t)) ?? selected.set(facetOf(t), new Set()).get(facetOf(t))!).add(t);
  const tokensOf = (item: CatalogItem) => values.get(itemKey(item)) ?? [];
  const passes = (item: CatalogItem, except?: FacetKey): boolean => {
    for (const [f, sel] of selected) {
      if (f === except) continue;
      if (!tokensOf(item).some((v) => sel.has(v.token))) return false;
    }
    return true;
  };
  const facets: FacetView[] = FACETS.map(({ key, label, order }) => {
    const counts = new Map<string, number>();
    for (const item of candidates) {
      if (!passes(item, key)) continue;
      const seen = new Set<string>();
      for (const v of tokensOf(item)) if (facetOf(v.token) === key && !seen.has(v.token)) {
        seen.add(v.token);
        counts.set(v.token, (counts.get(v.token) ?? 0) + 1);
      }
    }
    const sel = selected.get(key) ?? new Set<string>();
    for (const t of sel) if (!counts.has(t)) counts.set(t, 0);
    const options = [...counts].map(([token, count]) => {
      const v = meta.get(token)!;
      return { token, label: v.label, ...(v.group ? { group: v.group } : {}), count, selected: sel.has(token) };
    });
    if (order) options.sort((a, b) => order.indexOf(a.token) - order.indexOf(b.token));
    else options.sort((a, b) => b.count - a.count || (a.group ?? "").localeCompare(b.group ?? "", "en") || a.label.localeCompare(b.label, "en"));
    return { key, label, options };
  });
  const labels = filters.map((token) => {
    const v = meta.get(token)!;
    return { token, text: v.group ? `${v.group}: ${v.label}` : v.label };
  });
  return { filters, labels, keep: (item) => passes(item), facets };
}
