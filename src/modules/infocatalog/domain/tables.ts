// How undo treats InfoCatalog's table (slice 42, step 1's C2 a, C3 a): its rows follow the item they point to, so an
// item's delete takes its entry in the same change group and that group's Undo brings both back; but a group that writes
// only catalog entries is not an undo step (`ownSteps: false`, A7.7: no Undo in the catalog). Never in a baseline (A7.7).

import type { BaselineFlag } from "@/domain/baseline/tables";
import type { ModuleTableClass } from "@/domain/commands/undo";
import { ENTRY_ITEM_COLUMNS, ENTRY_ITEM_TABLES, type InfoCatalogTable } from "./types";

// Slice 44: the catalog editors are an organization setting, outside undo (as `organization_member` and the licences) and
// never in a baseline.
export const INFOCATALOG_BASELINE: Readonly<Record<InfoCatalogTable, BaselineFlag>> = { catalog_entry: "out", catalog_editor: "out" };

export const INFOCATALOG_UNDO: Readonly<Record<InfoCatalogTable, ModuleTableClass>> = {
  catalog_entry: {
    parents: ENTRY_ITEM_COLUMNS.map((c) => [c, ENTRY_ITEM_TABLES[c]] as const),
    noun: "catalog entry",
    ownSteps: false,
    // slice 44: an image written before slice 44 had no owner or steward
    defaults: { owner_text: null, steward_text: null },
  },
  catalog_editor: "outside undo",
};
