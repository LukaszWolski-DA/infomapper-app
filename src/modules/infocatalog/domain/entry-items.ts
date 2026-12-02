// The catalog's items with their entries (slice 42, S42-05; step 1's § 7 and § 9): after InfoMapper and the modules built
// a workspace's items, an item with a live entry gets its description and tags into the fields the search reads on its
// last tier ("in a rule or another field"), its tags for the results and a "#" query, and the mark "Catalog". Examples
// are never searched (a hidden example must not make an item found). Pure.

import type { CatalogItem } from "@/domain/catalog/items";
import type { LineageTarget } from "@/domain/model/lineage";
import { entryTargetOf } from "./entry";
import { ENTRY_ITEM_COLUMNS, type CatalogEntry } from "./types";

/** `target`: a module kind's lineage target (a fact as its entity, a measure as its attribute), asked only for those. */
export function withEntries(items: readonly CatalogItem[], entries: readonly CatalogEntry[], target: (item: CatalogItem) => LineageTarget | null): CatalogItem[] {
  const live = entries.filter((e) => e.deleted_at === null);
  if (!live.length) return [...items];
  const at = new Map<string, CatalogEntry>();
  for (const e of live) {
    const column = ENTRY_ITEM_COLUMNS.find((c) => e[c] !== null);
    if (column) at.set(`${column}:${e[column]}`, e);
  }
  return items.map((item) => {
    const place = entryTargetOf(item, target(item));
    const e = place && at.get(`${place.column}:${place.id}`);
    if (!e) return item;
    return {
      ...item,
      // slice 44 (S44-04): the owner and steward set on the item itself (inherited ones are not searched)
      fields: { ...item.fields, other: [...item.fields.other, ...(e.description ? [e.description] : []), ...e.tags, ...(e.owner_text ? [e.owner_text] : []), ...(e.steward_text ? [e.steward_text] : [])] },
      marks: [...item.marks, { t: "catalog" as const }],
      tags: e.tags,
    };
  });
}
