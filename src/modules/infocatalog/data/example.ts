// The help's example, InfoCatalog's part (fix/help-1-content, decision (a) 4 and B2; Q5 of its step 1): the example
// organization's `infocatalog` licence, the workspace shown in InfoCatalog, and catalog entries for the entities Customer,
// Rental and Station, written by Alex: a description in practice, two made-up examples, tags, owner "Operations team" and
// steward Sam Reviewer. The example's catalog is read by everyone signed in, read-only, in the example's window
// (`src/data/example/store.ts`). Run by `buildExample` (`src/compose/example-seed.ts`).

import { EXAMPLE_AT, EXAMPLE_IDS, EXAMPLE_PEOPLE, exampleId } from "@/data/example/ids";
import type { DevDb } from "@/data/local/schema";
import { ENTRY_ITEM_COLUMNS, type CatalogEntry, type CatalogExample, type EntryItemColumn } from "../domain/types";

/** The entries' owner and steward (B2). */
export const EXAMPLE_CATALOG_PEOPLE = { owner: "Operations team", steward: EXAMPLE_PEOPLE.sam.display_name } as const;

/** The example's entries: the entity by its seed key, then the entry's fields (tags without "#", as stored). */
export const EXAMPLE_ENTRIES: readonly { readonly entity: string; readonly description: string; readonly examples: readonly CatalogExample[]; readonly tags: readonly string[] }[] = [
  {
    entity: "customer",
    description:
      "Someone with an account in the booking app, whether they have ridden yet or not.\nOne customer per customer number: a person who signs up again with another e-mail address is a second customer until support merges the two.",
    examples: [
      { value: "C-104233 · Maria Lopez · Riverside", note: "A customer as the booking app shows them", made_up: true },
      { value: "C-209981 · Tom Becker · Old Town", note: "A customer who has not ridden yet", made_up: true },
    ],
    tags: ["customer", "personal-data"],
  },
  {
    entity: "rental",
    description:
      "One ride: it starts when the bike is taken from a station and ends when it is docked again.\nA ride cancelled within two minutes is kept with its status, so it can be left out of the revenue.",
    examples: [
      { value: "R-2026-0045121 · Central Station → Harbour · 18 min · 3.40", note: "A finished ride", made_up: true },
      { value: "R-2026-0045130 · Old Town → Old Town · 1 min · 0.00", note: "A ride cancelled at once", made_up: true },
    ],
    tags: ["rental"],
  },
  {
    entity: "station",
    description: "A docking station where rides start and end. The station code is painted on its first dock and never reused.",
    examples: [
      { value: "CEN01 · Central Station · Riverside", note: "A busy station", made_up: true },
      { value: "HAR02 · Harbour · Old Town", note: "A station by the water", made_up: true },
    ],
    tags: ["station"],
  },
];

export function addExampleCatalog(db: DevDb & { catalog_entry: CatalogEntry[] }): void {
  const workspace = db.workspace.find((w) => w.id === EXAMPLE_IDS.workspace);
  if (!workspace) throw new Error("Example: no workspace");
  const alex = EXAMPLE_PEOPLE.alex.id;
  db.organization_licence.push({ id: exampleId("infocatalog:licence"), version: 1, created_at: EXAMPLE_AT, created_by: alex, updated_at: EXAMPLE_AT, updated_by: alex, deleted_at: null, organization_id: EXAMPLE_IDS.organization, module: "infocatalog" });
  workspace.catalog_shown = true;
  for (const e of EXAMPLE_ENTRIES) {
    const entity = exampleId(`entity:${e.entity}`);
    if (!db.entity.some((x) => x.id === entity)) throw new Error(`Example: no entity ${e.entity}`);
    const items = Object.fromEntries(ENTRY_ITEM_COLUMNS.map((c) => [c, c === ("entity_id" satisfies EntryItemColumn) ? entity : null])) as Pick<CatalogEntry, EntryItemColumn>;
    db.catalog_entry.push({
      id: exampleId(`infocatalog:entry:${e.entity}`),
      workspace_id: EXAMPLE_IDS.workspace,
      ...items,
      description: e.description,
      examples: e.examples.map((x) => ({ ...x })),
      tags: [...e.tags],
      owner_text: EXAMPLE_CATALOG_PEOPLE.owner,
      steward_text: EXAMPLE_CATALOG_PEOPLE.steward,
      version: 1,
      created_at: EXAMPLE_AT,
      created_by: alex,
      updated_at: EXAMPLE_AT,
      updated_by: alex,
      deleted_at: null,
    });
  }
}
