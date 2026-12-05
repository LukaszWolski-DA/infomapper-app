// InfoCatalog's own content (slice 42, D-94, AD-44): the catalog entry, one per item, written in InfoCatalog and kept
// apart from the model (A7.7). The module's first table: it points to InfoMapper's rows, never the other way (AD-33).
// Examples and tags are JSON read and written whole, never searched in SQL (AD-18's fourth place, step 1's C4 a).

import type { Uuid } from "@/domain/ids";
import type { StandardColumns, VersionedColumns } from "@/domain/types";

/** The limits (Claude's technical calls, step 1's § 5 and § 8; slice 44: a name, owner or steward, at most 80). */
export const ENTRY_LIMITS = { description: 10_000, examples: 10, value: 500, note: 500, tags: 20, tag: 40, name: 80 } as const;

/** One example of the data: a value, an optional note, and whether it is made up (the default) or a real value. */
export interface CatalogExample {
  value: string;
  note: string | null;
  made_up: boolean;
}

/**
 * The columns an entry points to its item by, exactly one set (`catalog_entry_one_item_ck`). InfoCube's kinds use
 * InfoMapper's rows behind them (step 1's C1 a): a fact or a dimension its entity, a measure or a key its attribute.
 */
export const ENTRY_ITEM_COLUMNS = [
  "concept_id",
  "entity_id",
  "attribute_id",
  "relationship_id",
  "source_system_id",
  "source_table_id",
  "source_column_id",
  "mapping_id",
  "requirement_id",
  "classification_id",
  "stereotype_id",
] as const;
export type EntryItemColumn = (typeof ENTRY_ITEM_COLUMNS)[number];

/** The InfoMapper table each item column points to (its foreign key, and its parent for the cascade). */
export const ENTRY_ITEM_TABLES: Readonly<Record<EntryItemColumn, string>> = {
  concept_id: "concept",
  entity_id: "entity",
  attribute_id: "attribute",
  relationship_id: "relationship",
  source_system_id: "source_system",
  source_table_id: "source_table",
  source_column_id: "source_column",
  mapping_id: "mapping",
  requirement_id: "requirement",
  classification_id: "classification",
  stereotype_id: "stereotype",
};

/** A catalog entry (`catalog_entry`). Never empty: some text, an example or a tag (`catalog_entry_not_empty_ck`). */
export interface CatalogEntry extends StandardColumns {
  concept_id: Uuid | null;
  entity_id: Uuid | null;
  attribute_id: Uuid | null;
  relationship_id: Uuid | null;
  source_system_id: Uuid | null;
  source_table_id: Uuid | null;
  source_column_id: Uuid | null;
  mapping_id: Uuid | null;
  requirement_id: Uuid | null;
  classification_id: Uuid | null;
  stereotype_id: Uuid | null;
  /** Plain text with line breaks; null, or 1 to 10,000 characters without blanks around it. */
  description: string | null;
  /** In the order written; at most 10. */
  examples: CatalogExample[];
  /** Each 1 to 40 characters, no comma, no leading "#", unique by its folded name; at most 20. */
  tags: string[];
  /**
   * Slice 44 (S44-01, A8): the owner and the data steward, free text (a person or a group, inside or outside InfoLabs),
   * 1 to 80 characters without blanks around it and no run of white space inside; null: not set here (the item follows
   * its parent, S44-02). Rows written before slice 44 read them as null (`TableRules.defaults`).
   */
  owner_text: string | null;
  steward_text: string | null;
}

/**
 * Slice 44 (S44-03, A4.1, A7.3): a catalog editor of an organization (`catalog_editor`), granted by its owners and admins
 * (`created_by`, `created_at`), taken away by a soft delete (`updated_by`, `deleted_at`). One live row per organization and
 * person. No workspace: an organization setting. A person who is no longer a member is no editor (the rights ignore it).
 */
export interface CatalogEditor extends VersionedColumns {
  organization_id: Uuid;
  user_id: Uuid;
}

/** InfoCatalog's tables with their row types. */
export interface InfoCatalogRows {
  catalog_entry: CatalogEntry;
  catalog_editor: CatalogEditor;
}
export type InfoCatalogTable = keyof InfoCatalogRows;
/** InfoCatalog's own tables read with the catalog's rows, per workspace (slice 42); the editors are the organization's. */
export const INFOCATALOG_TABLES: readonly InfoCatalogTable[] = ["catalog_entry"];
/** Slice 44: the table that makes a person a catalog editor, named to the store by the composition root (AD-33). */
export const CATALOG_EDITORS_TABLE = "catalog_editor" satisfies InfoCatalogTable;

// The module's tables join the tables a command may write (AD-33): InfoMapper's code never names them.
declare module "@/domain/types" {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the augmentation adds InfoCatalog's table
  interface WritableRows extends InfoCatalogRows {}
}
