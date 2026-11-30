// An export's request (slice 41, S41-03, S41-04; step 4's answers, deviation 1): `GET /catalog/export` with the
// catalog's address (the search, the tab, the table's settings and the drawer's item, read as the page's address is
// read) and what to make, its format and the browser's time. Pure; the page builds the address, the route reads it.

import { addressOf, stateOf } from "./address";
import type { CatalogState } from "./view";

export const EXPORT_PATH = "/catalog/export";

export type ExportWhat = "item" | "results" | "table";
export type ExportFormat = "md" | "csv";

export interface ExportRequest {
  readonly what: ExportWhat;
  readonly format: ExportFormat;
  /** The page's state; an item's export takes its `item`. */
  readonly state: CatalogState;
  /** When it is made, as the browser says it (`localTimestamp`). */
  readonly generated: string;
  /** The browser's offset from UTC in minutes (a fact's time in the reader's zone). */
  readonly offset: number;
}

/** The route's address for an export. */
export function exportAddress(r: ExportRequest): string {
  const p = new URLSearchParams(addressOf(r.state).slice("/catalog?".length));
  p.set("what", r.what);
  p.set("format", r.format);
  p.set("generated", r.generated);
  p.set("offset", String(r.offset));
  return `${EXPORT_PATH}?${p.toString()}`;
}

/** The request an address asks for; null when it is not one (no organization, an unknown kind or format, a CSV of an item). */
export function exportRequestOf(params: URLSearchParams): ExportRequest | null {
  const org = params.get("org");
  const what = params.get("what");
  const format = params.get("format");
  if (!org || (what !== "item" && what !== "results" && what !== "table") || (format !== "md" && format !== "csv")) return null;
  if (what === "item" && format !== "md") return null;
  const record: Record<string, string | string[]> = {};
  for (const key of new Set(params.keys())) {
    const all = params.getAll(key);
    record[key] = all.length > 1 ? all : all[0]!;
  }
  const state = stateOf(record, org);
  if (what === "item" && !state.item) return null;
  const offset = Number(params.get("offset"));
  return {
    what,
    format,
    state,
    generated: (params.get("generated") ?? "").slice(0, 40),
    offset: Number.isFinite(offset) ? Math.max(-900, Math.min(900, Math.round(offset))) : 0,
  };
}
