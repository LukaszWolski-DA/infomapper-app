// What the search page draws (slice 39, S39-03): an answer as plain data the browser receives, built on the server from
// the search (`search.ts`) and the scope. Pure. The words are the PRD's and the prototype's (layout B).

import type { CatalogItem, CatalogMark, CatalogTab } from "@/domain/catalog/items";
import type { DefinitionLine, TextRange } from "@/domain/catalog/match";
import type { Uuid } from "@/domain/ids";
import type { CatalogOrganization, CatalogWorkspace } from "@/domain/permissions";
import { filledText, type Completeness } from "./completeness";
import type { FacetView, FilterLabel } from "./facets";
import { ALL_TAB, type CatalogAnswer } from "./search";
import type { CatalogTabKey, TableState } from "./table-address";

/** The address's state (C7): the organization, the words, the scope (a workspace, or the whole organization) and the tab. */
export interface CatalogState {
  readonly org: Uuid;
  readonly q: string;
  readonly scope: Uuid | null;
  readonly kind: string;
  /** The item open in the drawer (`{kind}:{workspaceId}:{id}`), or none. */
  readonly item: string | null;
  /** Slice 40 (S40-03, C7): the facet values ticked, as tokens (`facets.ts`). */
  readonly filters: readonly string[];
  /** Slice 40 (S40-04, C7): the conditions, as tokens (`conditions.ts`). */
  readonly conditions: readonly string[];
  /** Slice 41 (S41-01): "Search" or "Lineage table". */
  readonly tab: CatalogTabKey;
  /** Slice 41 (S41-01, S41-02, § 7): the lineage table's settings. */
  readonly table: TableState;
}

/** A condition as its chip shows it (S40-04): green for "has", orange for "has no". */
export interface ConditionView {
  readonly token: string;
  readonly has: boolean;
  readonly layer: string;
  readonly field: string | null;
  readonly values: readonly string[];
  readonly label: string;
}

export interface CatalogRowView {
  readonly key: string;
  readonly kind: string;
  readonly kindLabel: string;
  readonly id: Uuid;
  readonly workspaceId: Uuid;
  readonly name: string;
  readonly nameRanges: readonly TextRange[];
  readonly path: string;
  readonly pathRanges: readonly TextRange[];
  readonly definition: DefinitionLine | null;
  /** The workspace's name, when more than one is in scope. */
  readonly workspace: string | null;
  readonly marks: readonly { text: string; tone: "pii" | "plain" }[];
  /** Slice 42 (S42-05): the item's catalog tags, shown "#Tag" in Details. */
  readonly tags: readonly string[];
  /** Slice 44 (S44-04): the item's effective owner, "Owner: {name}" in Details after the tags; null when not set. */
  readonly owner: string | null;
  /**
   * Slice 45 (S45-01): "{met}/{total} filled" among the marks, only while something is missing (a complete item shows
   * nothing more), with its title; null otherwise and for a kind without completeness.
   */
  readonly completeness: { readonly text: string; readonly title: string } | null;
}

export interface CatalogTabView {
  readonly key: string;
  readonly label: string;
  readonly count: number;
}

export interface CatalogView {
  readonly state: CatalogState;
  readonly tabs: readonly CatalogTabView[];
  readonly rows: readonly CatalogRowView[];
  /** The tab's results beyond the first 200. */
  readonly more: number;
  /** Every result of the tab (the rows and `more`). */
  readonly total: number;
  /** Whether more than one workspace is in scope (the Workspace column). */
  readonly many: boolean;
  /** Slice 40 (S40-03): the four facets with their values and counts, while the filters are open or one is set; else null. */
  readonly facets: readonly FacetView[] | null;
  /** The filters set, as the summary line says them. */
  readonly filterLabels: readonly FilterLabel[];
  /** Slice 40 (S40-04): the conditions kept, in their order. */
  readonly conditions: readonly ConditionView[];
  /** The named values each condition field may take in scope (`{layer}.{field}`), while the filters are open. */
  readonly conditionOptions: Readonly<Record<string, readonly { value: string; label: string }[]>> | null;
  /** The whole filter as one line (S40-04); empty when nothing is set. */
  readonly query: string;
}

/** A tab's kind in the query line ("kind = attribute"). */
export const KIND_WORDS: Readonly<Record<string, string>> = {
  entities: "entity",
  attributes: "attribute",
  relationships: "relationship",
  concepts: "concept",
  tables: "source table",
  columns: "source column",
  mappings: "mapping",
  requirements: "requirement",
  classes: "classification or stereotype",
  facts: "fact",
  dimensions: "dimension",
  measures: "measure",
  keys: "key",
  "cube-mappings": "dimensional mapping",
};

const STATUS_WORDS: Readonly<Record<string, string>> = { review: "In review" };
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, " ");

/** A mark's words: "Personal data", a status, "Missing", "Retired"; slice 42: "Catalog". */
export function markText(m: CatalogMark): { text: string; tone: "pii" | "plain" } {
  if (m.t === "pii") return { text: "Personal data", tone: "pii" };
  if (m.t === "catalog") return { text: "Catalog", tone: "plain" };
  if (m.t === "status") return { text: STATUS_WORDS[m.status] ?? capital(m.status), tone: "plain" };
  return { text: m.t === "missing" ? "Missing" : "Retired", tone: "plain" };
}

/** The results' mark (the prototype's `.cp`): "4/5 filled", titled "Completeness: 4 of 5 filled"; none when complete. */
export function resultCompleteness(c: Completeness | null): CatalogRowView["completeness"] {
  if (!c || c.met === c.total) return null;
  return { text: `${c.met}/${c.total} filled`, title: `Completeness: ${filledText(c)}` };
}

/** The scope's options: "Whole organization (n workspaces)", then "Workspace: {name}", archived ones marked. */
export const scopeOptions = (organization: CatalogOrganization): { value: string; label: string }[] => [
  { value: "", label: `Whole organization (${organization.workspaces.length} workspace${organization.workspaces.length === 1 ? "" : "s"})` },
  ...organization.workspaces.map((w) => ({ value: w.id, label: `Workspace: ${w.name}${w.archived ? " · Archived" : ""}` })),
];

/** "All" and the tabs shown: a module's only where it is on in a workspace in scope. */
export function shownTabs(tabs: readonly (CatalogTab & { on?: (w: CatalogWorkspace) => boolean })[], scope: readonly CatalogWorkspace[]): CatalogTab[] {
  return tabs.filter((t) => !t.on || scope.some(t.on));
}

export function catalogView(
  state: CatalogState,
  answer: CatalogAnswer,
  tabs: readonly CatalogTab[],
  scope: readonly CatalogWorkspace[],
  filters: {
    readonly facets: readonly FacetView[] | null;
    readonly labels: readonly FilterLabel[];
    readonly conditions?: readonly ConditionView[];
    readonly conditionOptions?: CatalogView["conditionOptions"];
    readonly query?: string;
  } = { facets: null, labels: [] },
  /** Slice 45: a result's completeness (the composition root's, for the page's results only). */
  completenessOf?: (item: CatalogItem) => Completeness | null,
): CatalogView {
  const many = scope.length > 1;
  const names = new Map(scope.map((w) => [w.id, w]));
  const tabCounts: CatalogTabView[] = [{ key: ALL_TAB, label: "All", count: answer.counts[ALL_TAB] ?? 0 }, ...tabs.map((t) => ({ key: t.key, label: t.label, count: answer.counts[t.key] ?? 0 }))];
  const rows = answer.results.map((r) => {
    const w = names.get(r.item.workspaceId);
    return {
      key: `${r.item.workspaceId}:${r.item.kind}:${r.item.id}`,
      kind: r.item.kind,
      kindLabel: r.item.kindLabel,
      id: r.item.id,
      workspaceId: r.item.workspaceId,
      name: r.item.name,
      nameRanges: r.nameRanges,
      path: r.item.path,
      pathRanges: r.pathRanges,
      definition: r.definition,
      workspace: many && w ? w.name : null,
      marks: [...r.item.marks.map(markText), ...(w?.archived ? [{ text: "Archived", tone: "plain" as const }] : [])],
      tags: r.item.tags ?? [],
      owner: r.item.people?.owner ?? null,
      completeness: resultCompleteness(completenessOf?.(r.item) ?? null),
    };
  });
  const total = state.kind === ALL_TAB ? (state.q.trim() ? answer.counts[ALL_TAB] ?? 0 : 0) : answer.counts[state.kind] ?? 0;
  return {
    state,
    tabs: tabCounts,
    rows,
    more: answer.more,
    total,
    many,
    facets: filters.facets,
    filterLabels: filters.labels,
    conditions: filters.conditions ?? [],
    conditionOptions: filters.conditionOptions ?? null,
    query: filters.query ?? "",
  };
}
