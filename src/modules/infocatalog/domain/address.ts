// InfoCatalog's state in its address (slice 39, C7): `/catalog?org=…&q=…&scope=…&kind=…`. Read leniently: a missing or
// odd value reads as its default, so an edited address still opens a page (the rights decide what it shows). Slice 40
// (S40-03, S40-04, C7): the facet values ticked, `f=` once each (`facets.ts`' tokens), and the conditions, `c=` once
// each (`conditions.ts`); a malformed one is dropped. Slice 41 (§ 7): the tab and the lineage table's settings
// (`table-address.ts`), before the drawer's item.

import { isUuid } from "@/domain/ids";
import { conditionsOf } from "./conditions";
import { filtersOf } from "./facets";
import { itemRefText, parseItemRef } from "./item";
import { ALL_TAB } from "./search";
import { tableParams, tableStateOf, tabOf } from "./table-address";
import type { CatalogState } from "./view";

/** The longest query a search takes (longer text is cut). */
export const QUERY_MAX = 200;

type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined): string | undefined => (typeof v === "string" ? v : undefined);
const all = (v: string | string[] | undefined): string[] => (typeof v === "string" ? [v] : Array.isArray(v) ? v.filter((x) => typeof x === "string") : []);

export function stateOf(params: Params, org: string): CatalogState {
  const scope = one(params.scope);
  const kind = one(params.kind);
  return {
    org,
    q: (one(params.q) ?? "").slice(0, QUERY_MAX),
    scope: scope && isUuid(scope) ? scope : null,
    kind: kind && /^[a-z-]{1,40}$/.test(kind) ? kind : ALL_TAB,
    item: itemOf(one(params.item)),
    filters: filtersOf(all(params.f)),
    conditions: conditionsOf(all(params.c)),
    tab: tabOf(params),
    table: tableStateOf(params),
  };
}

/** An item's reference as the address holds it; an odd one is kept (cut) so the page answers "not found". */
function itemOf(text: string | undefined): string | null {
  if (text === undefined || text === "") return null;
  const ref = parseItemRef(text);
  return ref ? itemRefText(ref) : text.slice(0, 120);
}

/** The state as an address: only what differs from the defaults. */
export function addressOf(state: CatalogState): string {
  const p = new URLSearchParams({ org: state.org });
  if (state.q) p.set("q", state.q);
  if (state.scope) p.set("scope", state.scope);
  if (state.kind !== ALL_TAB) p.set("kind", state.kind);
  for (const f of state.filters) p.append("f", f);
  for (const c of state.conditions) p.append("c", c);
  tableParams(state.tab, state.table, p);
  if (state.item) p.set("item", state.item);
  return `/catalog?${p.toString()}`;
}

/**
 * Slice 41: a state the browser sent (a server action's input), read as an address is: every field through the same
 * lenient reads, so an odd one reads as its default. Null without an organization.
 */
export function stateFromInput(input: unknown): CatalogState | null {
  const x = (input ?? {}) as Record<string, unknown>;
  if (typeof x.org !== "string") return null;
  const text = (v: unknown) => (typeof v === "string" ? v : undefined);
  const texts = (v: unknown) => (Array.isArray(v) ? v.filter((s): s is string => typeof s === "string") : []);
  const t = (x.table ?? {}) as Record<string, unknown>;
  const sort = (t.sort ?? null) as { column?: unknown; dir?: unknown } | null;
  const params: Record<string, string | string[] | undefined> = {
    q: text(x.q),
    scope: text(x.scope),
    kind: text(x.kind),
    item: text(x.item),
    f: texts(x.filters),
    c: texts(x.conditions),
    tab: text(x.tab),
    start: text(t.start),
    cols: Array.isArray(t.columns) ? texts(t.columns).join(",") : undefined,
    show: Array.isArray(t.show) ? [...texts(t.show), ...(t.gapsOnly === true ? ["gaps"] : [])].join(",") : t.gapsOnly === true ? "status,gaps" : undefined,
    rel: text(t.relatedTo),
    lf: text(t.filter),
    sort: sort && typeof sort.column === "string" ? `${sort.column}.${sort.dir === 1 ? "asc" : "desc"}` : undefined,
  };
  return stateOf(params, x.org);
}
