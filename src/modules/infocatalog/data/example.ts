// The help's example, InfoCatalog's part (fix/help-1-content, decision (a) 4 and B2; Q5 of its step 1): the example
// organization's `infocatalog` licence, the workspace shown in InfoCatalog, and catalog entries for the entities Customer,
// Rental and Station, written by Alex: a description in practice, two made-up examples, tags, owner "Operations team" and
// steward Sam Reviewer. Slice 58 (Help 5a, D-S3, D-T1): an entry on the source system FLEET (owner and steward only, which
// its tables and columns inherit) and one on the attribute Customer.email (a description and #personal-data, no examples;
// its owner and steward inherited from Customer). The example's catalog is read by everyone signed in, read-only, in the
// example's window (`src/data/example/store.ts`). Run by `buildExample` (`src/compose/example-seed.ts`).

import { EXAMPLE_AT, EXAMPLE_IDS, EXAMPLE_PEOPLE, exampleId } from "@/data/example/ids";
import type { DevDb } from "@/data/local/schema";
import { ENTRY_ITEM_COLUMNS, type CatalogEntry, type CatalogExample, type EntryItemColumn } from "../domain/types";

/** The entries' owner and steward (B2). */
export const EXAMPLE_CATALOG_PEOPLE = { owner: "Operations team", steward: EXAMPLE_PEOPLE.sam.display_name } as const;

/** Slice 58 (D-S3): FLEET's owner and steward. */
export const EXAMPLE_FLEET_PEOPLE = { owner: "Fleet maintenance team", steward: EXAMPLE_PEOPLE.alex.display_name } as const;

/** An entry's item: the column that points to it and the item's seed key (`entity:customer`, `system:FLEET`). */
interface EntryItem {
  readonly column: EntryItemColumn;
  readonly key: string;
}

/**
 * The example's entries: the item, then the entry's fields (tags without "#", as stored); owner and steward null where the
 * item inherits them. An entity's entry keeps its id of fix/help-1-content (`infocatalog:entry:{entity}`); the others are
 * `infocatalog:entry:{item key}`.
 */
export const EXAMPLE_ENTRIES: readonly {
  readonly item: EntryItem;
  readonly description: string | null;
  readonly examples: readonly CatalogExample[];
  readonly tags: readonly string[];
  readonly owner: string | null;
  readonly steward: string | null;
}[] = [
  {
    item: { column: "entity_id", key: "entity:customer" },
    description:
      "Someone with an account in the booking app, whether they have ridden yet or not.\nOne customer per customer number: a person who signs up again with another e-mail address is a second customer until support merges the two.",
    examples: [
      { value: "C-104233 · Maria Lopez · Riverside", note: "A customer as the booking app shows them", made_up: true },
      { value: "C-209981 · Tom Becker · Old Town", note: "A customer who has not ridden yet", made_up: true },
    ],
    tags: ["customer", "personal-data"],
    ...EXAMPLE_CATALOG_PEOPLE,
  },
  {
    item: { column: "entity_id", key: "entity:rental" },
    description:
      "One ride: it starts when the bike is taken from a station and ends when it is docked again.\nA ride cancelled within two minutes is kept with its status, so it can be left out of the revenue.",
    examples: [
      { value: "R-2026-0045121 · Central Station → Harbour · 18 min · 3.40", note: "A finished ride", made_up: true },
      { value: "R-2026-0045130 · Old Town → Old Town · 1 min · 0.00", note: "A ride cancelled at once", made_up: true },
    ],
    tags: ["rental"],
    ...EXAMPLE_CATALOG_PEOPLE,
  },
  {
    item: { column: "entity_id", key: "entity:station" },
    description: "A docking station where rides start and end. The station code is painted on its first dock and never reused.",
    examples: [
      { value: "CEN01 · Central Station · Riverside", note: "A busy station", made_up: true },
      { value: "HAR02 · Harbour · Old Town", note: "A station by the water", made_up: true },
    ],
    tags: ["station"],
    ...EXAMPLE_CATALOG_PEOPLE,
  },
  // slice 58 (D-S3): FLEET's owner and steward, inherited by its tables and columns
  { item: { column: "source_system_id", key: "system:FLEET" }, description: null, examples: [], tags: [], ...EXAMPLE_FLEET_PEOPLE },
  // slice 58 (D-S3): Customer.email's own description; personal data, so no examples
  {
    item: { column: "attribute_id", key: "attribute:customer.email" },
    description: "The address the rider signed up with; also where receipts go.",
    examples: [],
    tags: ["personal-data"],
    owner: null,
    steward: null,
  },
];

/** The id of an entry of `EXAMPLE_ENTRIES` (an entity's as before slice 58). */
export const exampleEntryId = (item: EntryItem): string =>
  exampleId(item.column === "entity_id" ? `infocatalog:entry:${item.key.slice("entity:".length)}` : `infocatalog:entry:${item.key}`);

export function addExampleCatalog(db: DevDb & { catalog_entry: CatalogEntry[] }): void {
  const workspace = db.workspace.find((w) => w.id === EXAMPLE_IDS.workspace);
  if (!workspace) throw new Error("Example: no workspace");
  const alex = EXAMPLE_PEOPLE.alex.id;
  db.organization_licence.push({ id: exampleId("infocatalog:licence"), version: 1, created_at: EXAMPLE_AT, created_by: alex, updated_at: EXAMPLE_AT, updated_by: alex, deleted_at: null, organization_id: EXAMPLE_IDS.organization, module: "infocatalog" });
  workspace.catalog_shown = true;
  const rowsOf: Readonly<Partial<Record<EntryItemColumn, readonly { id: string; deleted_at: string | null }[]>>> = {
    entity_id: db.entity,
    attribute_id: db.attribute,
    source_system_id: db.source_system,
  };
  for (const e of EXAMPLE_ENTRIES) {
    const id = exampleId(e.item.key);
    if (!rowsOf[e.item.column]?.some((x) => x.id === id && x.deleted_at === null)) throw new Error(`Example: no ${e.item.key}`);
    const items = Object.fromEntries(ENTRY_ITEM_COLUMNS.map((c) => [c, c === e.item.column ? id : null])) as Pick<CatalogEntry, EntryItemColumn>;
    db.catalog_entry.push({
      id: exampleEntryId(e.item),
      workspace_id: EXAMPLE_IDS.workspace,
      ...items,
      description: e.description,
      examples: e.examples.map((x) => ({ ...x })),
      tags: [...e.tags],
      owner_text: e.owner,
      steward_text: e.steward,
      version: 1,
      created_at: EXAMPLE_AT,
      created_by: alex,
      updated_at: EXAMPLE_AT,
      updated_by: alex,
      deleted_at: null,
    });
  }
}
