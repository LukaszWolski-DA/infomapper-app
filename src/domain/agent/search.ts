// The agent's search (slice 65, A2 `find_elements`): InfoCatalog's matching and ranking (`catalog/match.ts`: case and
// accents ignored, every word found, the name first), over a file's elements by name, alias and definition. A path typed
// whole ("Customer.email", "CRM:dbo.customers") finds its element first. "#" is an ordinary character here. Pure.

import { foldedWords, foldText } from "../catalog/fold";
import type { CatalogItem } from "../catalog/items";
import { indexCatalogItem, matchTier } from "../catalog/match";
import { compareText } from "../export/order";
import { refOf, type AgentElement, type ElementRef } from "./elements";

export interface FoundElement extends ElementRef {
  readonly alias?: string;
  /** Where the query's words are. */
  readonly found_in: readonly ("name" | "alias" | "definition" | "path")[];
}

/** An element as the catalog's matching reads one. */
const asItem = (e: AgentElement): CatalogItem => ({
  kind: e.kind,
  kindLabel: e.kind,
  id: e.id,
  workspaceId: "",
  name: e.name,
  path: e.path,
  definition: null,
  fields: { alias: e.alias ? [e.alias] : [], definition: e.texts, other: [] },
  marks: [],
  order: 0,
  anchors: { entities: [], tables: [] },
});

export function searchElements(elements: readonly AgentElement[], query: string, options: { kind?: string; kinds: readonly string[] }): FoundElement[] {
  const words = foldedWords(query);
  if (!words.length) return [];
  const asked = { words, whole: words.join(" "), tags: [] };
  const place = new Map(options.kinds.map((k, i) => [k, i]));
  const found: { tier: number; e: AgentElement; row: FoundElement }[] = [];
  for (const e of elements) {
    if (options.kind && e.kind !== options.kind) continue;
    const x = indexCatalogItem(asItem(e));
    const byPath = foldText(e.path) === asked.whole;
    const tier = byPath ? 0 : matchTier(x, asked);
    if (tier === null) continue;
    const holds = (text: string) => words.some((w) => text.includes(w));
    const where = [...(holds(x.name) ? (["name"] as const) : []), ...(x.alias.some(holds) ? (["alias"] as const) : []), ...(holds(x.definition) ? (["definition"] as const) : [])];
    found.push({ tier, e, row: { ...refOf(e), ...(e.alias ? { alias: e.alias } : {}), found_in: where.length ? where : ["path"] } });
  }
  found.sort((a, b) => a.tier - b.tier || (place.get(a.e.kind) ?? 0) - (place.get(b.e.kind) ?? 0) || compareText(a.e.path, b.e.path) || compareText(a.e.id, b.e.id));
  return found.map((f) => f.row);
}
