// InfoCatalog's table in the local data file and the rules the database would enforce on it (slice 42), mirroring
// supabase/migrations/20261202120000_infocatalog_entries.sql. Registered with the store by `src/compose/`. The element
// rules of the JSON arrays (an example's lengths, a tag's) are checked here as in the SQL's shape only; the domain's
// command (`entry.ts`) checks the rest, as a document's recipe is checked (slice 25).

// Slice 44 (migration 20261203120000_infocatalog_responsibility.sql): the entry's owner and steward (rows written before
// read them as null, `defaults`) and the catalog editors, an organization's rows without a workspace.

import { model, type AnyRow, type TableRules } from "@/data/local/schema";
import { ENTRY_ITEM_COLUMNS, ENTRY_ITEM_TABLES, ENTRY_LIMITS, type CatalogEditor, type CatalogEntry, type InfoCatalogTable } from "../domain/types";

/** InfoCatalog's tables in the file, absent until their first row (the AD-31 schema check reads this interface). */
export interface InfoCatalogDb {
  catalog_entry: CatalogEntry[];
  catalog_editor: CatalogEditor[];
}

/** A name column's check: null, or 1 to 80 characters without blanks around it (`catalog_entry_owner_ck`). */
const nameOk = (v: unknown) => v === null || v === undefined || (typeof v === "string" && v.length >= 1 && v.length <= ENTRY_LIMITS.name && v === v.trim());

const isSet = (v: unknown) => v !== null && v !== undefined;
const items = (r: AnyRow) => ENTRY_ITEM_COLUMNS.filter((c) => isSet(r[c])).length;

export const INFOCATALOG_RULES: Readonly<Record<InfoCatalogTable, TableRules>> = {
  catalog_entry: {
    key: ["id"],
    foreignKeys: { ...model, ...ENTRY_ITEM_TABLES },
    // one live entry per item (`catalog_entry_{column}_uq`, partial indexes)
    unique: ENTRY_ITEM_COLUMNS.map((c) => ({ columns: [c], live: true, where: (r: AnyRow) => isSet(r[c]) })),
    // slice 44: rows written before read their owner and steward as null
    defaults: { owner_text: null, steward_text: null },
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
      { name: "catalog_entry_owner_ck", test: (r: AnyRow) => nameOk(r.owner_text) },
      { name: "catalog_entry_steward_ck", test: (r: AnyRow) => nameOk(r.steward_text) },
      {
        name: "catalog_entry_not_empty_ck",
        test: (r: AnyRow) =>
          r.description !== null ||
          (Array.isArray(r.examples) && r.examples.length > 0) ||
          (Array.isArray(r.tags) && r.tags.length > 0) ||
          isSet(r.owner_text) ||
          isSet(r.steward_text),
      },
    ],
  },
  // slice 44: one live row per organization and person (`catalog_editor_live_uq`)
  catalog_editor: {
    key: ["id"],
    foreignKeys: { organization_id: "organization", user_id: "app_user", created_by: "app_user", updated_by: "app_user" },
    unique: [{ columns: ["organization_id", "user_id"], live: true }],
  },
};
