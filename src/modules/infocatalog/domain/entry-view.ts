// The drawer's Catalog box as the browser receives it (slice 42, S42-02, S42-03; step 1's § 6, C1 a, C7 a). Plain data,
// built on the server (`catalogItemView`): the entry, whether the person may write it, and whether the item is personal
// data. On a personal-data item a reader's answer never holds a real value (dropped here, on the server); a writer's holds
// every example, each real one marked, so the dialog can say so and the save refuses it while it is left.

import type { CatalogEntry } from "./types";
import { ENTRY_TEXTS } from "./entry";

/** The box's words (the PRD's, section 2). */
export const BOX_TEXTS = {
  title: "Catalog",
  note: "· written in InfoCatalog",
  empty: "No catalog entry yet.",
  write: "Write a catalog entry",
  edit: "Edit catalog entry",
  examples: "Examples",
  show: "Show examples",
  hide: "Hide examples",
  madeUp: "Made up",
  real: "Real value",
  realOnPersonalData: "Real value on personal data: remove it or mark it made up",
  someone: "someone",
  noEntries: ENTRY_TEXTS.noEntries,
} as const;

export interface EntryExampleView {
  readonly value: string;
  readonly note: string | null;
  readonly madeUp: boolean;
}

export interface EntryView {
  readonly version: number;
  readonly description: string | null;
  readonly examples: readonly EntryExampleView[];
  readonly tags: readonly string[];
  /** The last writer's name, or "someone" for a person no longer in the workspace. */
  readonly changedBy: string;
  /** ISO time; the browser writes it in its own zone. */
  readonly changedAt: string;
}

/** `none`: a kind with no entries yet (a dimensional mapping, C1 a). */
export type CatalogBoxView =
  | { readonly kind: "none" }
  | {
      readonly kind: "entry";
      /** `catalogWritable` for the item's workspace (never in an archived one). */
      readonly writable: boolean;
      /** S40-04's rule for the item (C7 a). */
      readonly personalData: boolean;
      /** The organization's name, for the dialog's "One list for {organization}:". */
      readonly organization: string;
      readonly entry: EntryView | null;
    };

export interface CatalogBoxInput {
  /** Whether the item's kind has entries (`entryTargetOf` answered a place). */
  readonly hasPlace: boolean;
  readonly entry: CatalogEntry | null;
  readonly writable: boolean;
  readonly personalData: boolean;
  readonly organization: string;
  /** A member's name; undefined for a person no longer in the workspace. */
  readonly nameOf: (userId: string) => string | undefined;
}

/** The box's view; a reader of a personal-data item gets its made-up examples only. */
export function catalogBoxView(input: CatalogBoxInput): CatalogBoxView {
  if (!input.hasPlace) return { kind: "none" };
  const e = input.entry;
  const examples = (e?.examples ?? [])
    .filter((x) => input.writable || !input.personalData || x.made_up)
    .map((x) => ({ value: x.value, note: x.note, madeUp: x.made_up }));
  return {
    kind: "entry",
    writable: input.writable,
    personalData: input.personalData,
    organization: input.organization,
    entry: e && {
      version: e.version,
      description: e.description,
      examples,
      tags: e.tags,
      changedBy: input.nameOf(e.updated_by) ?? BOX_TEXTS.someone,
      changedAt: e.updated_at,
    },
  };
}
