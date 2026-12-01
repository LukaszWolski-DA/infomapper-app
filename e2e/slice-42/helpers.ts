// Slice 42's helpers. Slice 39's to 41's sign in, grant the licence, open the drawer, read Lineage and Impact and open the
// lineage table; these find the demo's source systems (S42-01).

import { readDb } from "../../src/data/local/file";
import { E2E_DB } from "../config";
import { RETAIL } from "../slice-39/helpers";

export * from "../slice-41/helpers";

/** A live source system of "Retail Co – DWH" by its name. */
export async function systemId(name: string, ws: string = RETAIL): Promise<string> {
  const db = await readDb(E2E_DB);
  return db.source_system.find((s) => s.workspace_id === ws && s.deleted_at === null && s.name === name)!.id;
}

/** The live tables of a system, in the file's order, with their column counts. */
export async function tablesOf(system: string): Promise<{ name: string; columns: number }[]> {
  const db = await readDb(E2E_DB);
  return db.source_table
    .filter((t) => t.source_system_id === system && t.deleted_at === null)
    .map((t) => ({ name: t.name, columns: db.source_column.filter((c) => c.source_table_id === t.id && c.deleted_at === null).length }));
}
