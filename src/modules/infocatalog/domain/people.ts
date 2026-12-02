// The names of who answers for an item (slice 44, S44-01, A8, step 1's Q2, Łukasz's R2 b) and what each kind may set.
// Pure; shared by the save (`entry.ts`) and the Responsibility (`responsibility.ts`).
//
// A name is text only, a person or a group, inside or outside InfoLabs: no account, no rights. Stored with its blanks
// around dropped and every run of white space inside it one space, at most 80 characters. A typed name equal to a known
// one by the tags' folding (`foldText`: letter case and accents, the facet's folding too) takes the known spelling.

import { foldText } from "@/domain/catalog/fold";
import type { EntryTarget } from "./entry";
import type { EntryItemColumn } from "./types";

/** What an item may set of its own: both roles, the steward only (a requirement), or none (a mapping). */
export type PeopleKind = "both" | "steward" | "none";

/** The columns whose items set both roles. */
const BOTH: ReadonlySet<EntryItemColumn> = new Set(["source_system_id", "source_table_id", "source_column_id", "entity_id", "attribute_id"]);

/** What an item at an entry's place may set (null place: no entry at all, as a dimensional mapping). */
export function peopleKindOf(place: EntryTarget | null): PeopleKind {
  if (!place) return "none";
  if (BOTH.has(place.column)) return "both";
  return place.column === "requirement_id" ? "steward" : "none";
}

/** Whether an item at an entry's place has a Responsibility section: the kinds that set people and a mapping. */
export const hasResponsibility = (place: EntryTarget | null): boolean => !!place && (peopleKindOf(place) !== "none" || place.column === "mapping_id");

/** A name as stored: blanks around it dropped, every run of white space inside it one space. */
export const normalName = (text: string): string => text.replace(/\s+/gu, " ").trim();

/**
 * The names the dialog suggests (S44-01, step 1's Q2): the organization's members and the names its entries use, one per
 * folded name (the first spelling kept: members first), sorted.
 */
export function peopleList(members: Iterable<string>, people: Iterable<string>): string[] {
  const out = new Map<string, string>();
  for (const list of [members, people]) for (const raw of list) {
    const name = normalName(raw);
    if (name && !out.has(foldText(name))) out.set(foldText(name), name);
  }
  return [...out.values()].sort((a, b) => a.localeCompare(b));
}

/** A typed name as stored (R2 b): normalised; a known name equal by the tags' folding gives its spelling. */
export function spelledName(text: string, known: readonly string[]): string {
  const name = normalName(text);
  const key = foldText(name);
  return known.find((k) => foldText(k) === key) ?? name;
}

