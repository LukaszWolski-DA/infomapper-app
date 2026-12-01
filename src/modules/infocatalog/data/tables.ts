// InfoCatalog's table in the local data file and the rules the database would enforce on it (slice 42), mirroring
// supabase/migrations/20261202120000_infocatalog_entries.sql. Registered with the store by `src/compose/`. The element
// rules of the JSON arrays (an example's lengths, a tag's) are checked here as in the SQL's shape only; the domain's
// command (`entry.ts`) checks the rest, as a document's recipe is checked (slice 25).

import { model, type AnyRow, type TableRules } from "@/data/local/schema";
import { ENTRY_ITEM_COLUMNS, ENTRY_ITEM_TABLES, ENTRY_LIMITS, type CatalogEntry, type InfoCatalogTable } from "../domain/types";

/** InfoCatalog's table in the file, absent until its first row (the AD-31 schema check reads this interface). */
export interface InfoCatalogDb {
  catalog_entry: CatalogEntry[];
}

const isSet = (v: unknown) => v !== null && v !== undefined;
const items = (r: AnyRow) => ENTRY_ITEM_COLUMNS.filter((c) => isSet(r[c])).length;

export const INFOCATALOG_RULES: Readonly<Record<InfoCatalogTable, TableRules>> = {
  catalog_entry: {
    key: ["id"],
    foreignKeys: { ...model, ...ENTRY_ITEM_TABLES },
    // one live entry per item (`catalog_entry_{column}_uq`, partial indexes)
    unique: ENTRY_ITEM_COLUMNS.map((c) => ({ columns: [c], live: true, where: (r: AnyRow) => isSet(r[c]) })),
    checks: [
      { name: "catalog_entry_one_item_ck", test: (r: AnyRow) => items(r) === 1 },
      {
        name: "catalog_entry_description_ck",
        test: (r: AnyRow) =>
          r.description === null ||
          (typeof r.description === "string" && r.description.length >= 1 && r.description.length <= ENTRY_LIMITS.description && r.description === r.description.trim()),
      },
      { name: "catalog_entry_examples_ck", test: (r: AnyRow) => Array.isArray(r.examples) && r.examples.length <= ENTRY_LIMITS.examples },
      { name: "catalog_entry_tags_ck", test: (r: AnyRow) => Array.isArray(r.tags) && r.tags.length <= ENTRY_LIMITS.tags },
      {
        name: "catalog_entry_not_empty_ck",
        test: (r: AnyRow) => r.description !== null || (Array.isArray(r.examples) && r.examples.length > 0) || (Array.isArray(r.tags) && r.tags.length > 0),
      },
    ],
  },
};
