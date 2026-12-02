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
import { ENTRY_ITEM_COLUMNS, type CatalogEditor, type CatalogEntry, type CatalogExample, type EntryItemColumn } from "../domain/types";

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
      owner_text: null,
      steward_text: null,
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

// ---- slice 44: owners, stewards and a catalog editor ----

/** Where slice 44's demo goes: the workspace and organization, the entries' writer, the editor and who granted it. */
export interface ResponsibilityDemoTarget extends CatalogDemoTarget {
  readonly organizationId: Uuid;
  /** Piotr Wiśniewski (a Reviewer there), made a catalog editor. */
  readonly editorId: Uuid;
  /** Łukasz, the organization's owner, who granted it. */
  readonly grantorId: Uuid;
}

/**
 * Slice 44's demo (PRD section 3, the prototype's `up9` and `up11`): CRM's owner "Piotr Wiśniewski" and steward "Anna
 * Nowak" (so its tables and columns inherit them), Sales Order's owner "Finance team", order_header's steward "Ewa
 * Zielińska (ERP, outside InfoLabs)", Customer.email's own owner "Łukasz" (Customer has none, so the attribute sets its
 * own); Piotr Wiśniewski a catalog editor of the organization, granted by Łukasz. On top of slice 42's entries (CRM's and
 * Customer.email's are changed, the other two are new). Run by the seed, the reset, `npm run demo`, `ui:check` and slice
 * 44's fixtures; never by an earlier fixture or `pg:seed`. False when slice 42's entries are missing, an item is missing,
 * or it ran already.
 */
export const DEMO_PEOPLE: readonly { readonly key: string; readonly column: EntryItemColumn; readonly find: (db: DevDb, ws: Uuid) => Uuid | undefined; readonly owner: string | null; readonly steward: string | null }[] = [
  { key: "crm", column: "source_system_id", find: DEMO_ENTRIES.find((d) => d.key === "crm")!.find, owner: "Piotr Wiśniewski", steward: "Anna Nowak" },
  {
    key: "sales-order",
    column: "entity_id",
    find: (db, ws) => db.entity.find((e) => e.workspace_id === ws && e.deleted_at === null && e.model_level === "logical" && e.name === "Sales Order")?.id,
    owner: "Finance team",
    steward: null,
  },
  {
    key: "order_header",
    column: "source_table_id",
    find: (db, ws) => db.source_table.find((t) => t.workspace_id === ws && t.deleted_at === null && t.name === "order_header")?.id,
    owner: null,
    steward: "Ewa Zielińska (ERP, outside InfoLabs)",
  },
  { key: "customer.email", column: "attribute_id", find: DEMO_ENTRIES.find((d) => d.key === "customer.email")!.find, owner: "Łukasz", steward: null },
];

export function addResponsibilityDemo(
  db: DevDb & { catalog_entry?: CatalogEntry[]; catalog_editor?: CatalogEditor[] },
  t: ResponsibilityDemoTarget,
  at: string = new Date().toISOString(),
): boolean {
  const ws = t.workspaceId;
  const entries = db.catalog_entry ?? [];
  const editors = (db.catalog_editor ??= []);
  const editorId = seedId(ws, "infocatalog:editor:piotr");
  if (editors.some((e) => e.id === editorId)) return false;
  const found = DEMO_PEOPLE.map((d) => ({ d, item: d.find(db, ws) }));
  if (found.some((f) => !f.item)) return false;
  for (const { d, item } of found) {
    const i = entries.findIndex((e) => e.deleted_at === null && e[d.column] === item);
    if (i >= 0) {
      const e = entries[i]!;
      entries[i] = { ...e, owner_text: d.owner, steward_text: d.steward, version: e.version + 1, updated_at: at, updated_by: t.writerId };
      continue;
    }
    const items = Object.fromEntries(ENTRY_ITEM_COLUMNS.map((c) => [c, c === d.column ? item! : null])) as Pick<CatalogEntry, EntryItemColumn>;
    entries.push({
      id: seedId(ws, `infocatalog:entry:${d.key}`),
      workspace_id: ws,
      ...items,
      description: null,
      examples: [],
      tags: [],
      owner_text: d.owner,
      steward_text: d.steward,
      version: 1,
      created_at: at,
      created_by: t.writerId,
      updated_at: at,
      updated_by: t.writerId,
      deleted_at: null,
    });
  }
  db.catalog_entry = entries;
  editors.push({ id: editorId, organization_id: t.organizationId, user_id: t.editorId, version: 1, created_at: at, created_by: t.grantorId, updated_at: at, updated_by: t.grantorId, deleted_at: null });
  return true;
}
