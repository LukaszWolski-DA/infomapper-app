// InfoCatalog's demo (slice 42, PRD section 3, from the prototype's seeds): four catalog entries in "Retail Co – DWH",
// written by Anna (Modeler): the entity Customer (a longer description, two made-up examples, tags Core and CRM), its
// attribute email (personal data: one made-up example; tags Core and Contact data), the source table customers (a
// description, tag CRM) and the source system CRM (a description, tag Core), so "#Core" finds three items. Run by the
// seed, the reset and `npm run demo` (`addCatalogDemoData`) and by slice 42's fixtures; never by an earlier fixture, so
// their data stays as it was. No change event, as the seed's other rows. False when the workspace or an item is missing,
// or the entries are there already.

import type { DevDb } from "@/data/local/schema";
import { seedId } from "@/data/local/seed-model";
import type { Uuid } from "@/domain/ids";
import { ENTRY_ITEM_COLUMNS, type CatalogEntry, type CatalogExample, type EntryItemColumn } from "../domain/types";

export interface CatalogDemoTarget {
  readonly workspaceId: Uuid;
  /** Anna, who wrote the entries. */
  readonly writerId: Uuid;
}

/** The demo's entries: the item by kind and name, then the entry's fields. */
export const DEMO_ENTRIES: readonly {
  readonly key: string;
  readonly column: EntryItemColumn;
  readonly find: (db: DevDb, ws: Uuid) => Uuid | undefined;
  readonly description: string | null;
  readonly examples: readonly CatalogExample[];
  readonly tags: readonly string[];
}[] = [
  {
    key: "customer",
    column: "entity_id",
    find: (db, ws) => db.entity.find((e) => e.workspace_id === ws && e.deleted_at === null && e.model_level === "logical" && e.name === "Customer")?.id,
    description:
      "A person or a company that has bought from us at least once, or holds a loyalty card.\nOne customer per CRM number: a person with two e-mail addresses is still one customer.",
    examples: [
      { value: "C-00045123 · Anna Kowalska · Warsaw", note: "One customer as the CRM shows it", made_up: true },
      { value: "C-00098001 · Nordwind GmbH · Berlin", note: "A company customer", made_up: true },
    ],
    tags: ["Core", "CRM"],
  },
  {
    key: "customer.email",
    column: "attribute_id",
    find: (db, ws) => {
      const customer = db.entity.find((e) => e.workspace_id === ws && e.deleted_at === null && e.model_level === "logical" && e.name === "Customer");
      return db.attribute.find((a) => a.entity_id === customer?.id && a.deleted_at === null && a.name === "email")?.id;
    },
    description: null,
    examples: [{ value: "anna.kowalska@example.com", note: "The address the customer gave last", made_up: true }],
    tags: ["Core", "Contact data"],
  },
  {
    key: "customers",
    column: "source_table_id",
    find: (db, ws) => db.source_table.find((t) => t.workspace_id === ws && t.deleted_at === null && t.name === "customers")?.id,
    description: "The CRM's customer table, exported to the warehouse every night at 02:00.",
    examples: [],
    tags: ["CRM"],
  },
  {
    key: "crm",
    column: "source_system_id",
    find: (db, ws) => db.source_system.find((s) => s.workspace_id === ws && s.deleted_at === null && s.name === "CRM")?.id,
    description: "The customer relationship management system: customers, contacts and loyalty cards.",
    examples: [],
    tags: ["Core"],
  },
];

export function addCatalogDemo(db: DevDb & { catalog_entry?: CatalogEntry[] }, t: CatalogDemoTarget, at: string = new Date().toISOString()): boolean {
  const ws = t.workspaceId;
  if (!db.workspace.some((w) => w.id === ws)) return false;
  const id = (key: string) => seedId(ws, `infocatalog:entry:${key}`);
  const entries = (db.catalog_entry ??= []);
  if (entries.some((e) => e.id === id(DEMO_ENTRIES[0]!.key))) return false;
  const found = DEMO_ENTRIES.map((d) => ({ d, item: d.find(db, ws) }));
  if (found.some((f) => !f.item)) return false;
  for (const { d, item } of found) {
    const items = Object.fromEntries(ENTRY_ITEM_COLUMNS.map((c) => [c, c === d.column ? item! : null])) as Pick<CatalogEntry, EntryItemColumn>;
    entries.push({
      id: id(d.key),
      workspace_id: ws,
      ...items,
      description: d.description,
      examples: d.examples.map((x) => ({ ...x })),
      tags: [...d.tags],
      version: 1,
      created_at: at,
      created_by: t.writerId,
      updated_at: at,
      updated_by: t.writerId,
      deleted_at: null,
    });
  }
  return true;
}
