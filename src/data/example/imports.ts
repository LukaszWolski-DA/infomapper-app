// The help's example, its sources as an import file says them (slice 50, Help 2a; Q1, D-T4): a system's tables and
// columns written back in InfoMapper's source standard or as a SQL Server DDL script, from the example's own rows, so
// the import engine reads exactly what the seed holds. `addFirstImport` records a system's first import with the counts
// the engine gives that file on an empty workspace (`planCounts`), never typed; `src/data/example/later.ts` feeds the
// re-imports of 9 December through `importSources` with the same texts, changed as the story says.

import { toCsv } from "@/domain/import/delimited";
import type { ImportModel } from "@/domain/import/model";
import { buildPlan, planCounts } from "@/domain/import/plan";
import { readStandard } from "@/domain/import/standard";
import type { Uuid } from "@/domain/ids";
import { formatColumnType } from "@/domain/model/type-check";
import type { SourceColumn, SourceImport, SourceTable } from "@/domain/types";
import type { DevDb } from "../local/schema";
import { EXAMPLE_IDS, exampleId } from "./ids";

const HEAD = [
  "database", "schema", "table", "object_type", "file_format", "row_count", "table_comment",
  "column", "ordinal", "data_type", "nullable", "primary_key", "fk_name", "fk_ref_schema", "fk_ref_table", "fk_ref_column", "column_comment",
] as const;

const live = <R extends { deleted_at: string | null }>(rows: readonly R[]) => rows.filter((r) => r.deleted_at === null);

/** A column of a file: the stored column, or one the story adds, renames or changes. */
export type FileColumn = Pick<SourceColumn, "name" | "data_type" | "type_length" | "type_precision" | "type_scale" | "is_nullable" | "is_primary_key"> & { id?: Uuid };
/** How the story changes a table's columns in a re-import's file. */
export type ColumnEdit = (columns: FileColumn[]) => FileColumn[];

/** A system's live tables, in their stored order, each with its live columns by ordinal (missing ones included). */
export function systemTables(db: DevDb, systemId: Uuid): { table: SourceTable; columns: SourceColumn[] }[] {
  return live(db.source_table)
    .filter((t) => t.source_system_id === systemId)
    .map((table) => ({ table, columns: live(db.source_column).filter((c) => c.source_table_id === table.id).sort((a, b) => a.ordinal - b.ordinal) }));
}

/** The declared key a column is part of, as the standard names it. */
function keyOf(db: DevDb, column: FileColumn) {
  const pair = column.id ? live(db.source_relationship_column).find((p) => p.from_column_id === column.id) : undefined;
  const rel = pair && live(db.source_relationship).find((r) => r.id === pair.source_relationship_id);
  if (!pair || !rel) return null;
  const to = db.source_table.find((t) => t.id === rel.to_source_table_id)!;
  return { name: rel.name, schema: to.schema_name, table: to.name, column: db.source_column.find((c) => c.id === pair.to_column_id)!.name };
}

/** The system's tables in the standard (one row per column), each table's columns changed by `edits[tableName]`. */
export function standardText(db: DevDb, systemId: Uuid, edits: Readonly<Record<string, ColumnEdit>> = {}): string {
  const rows: (string | number)[][] = [[...HEAD]];
  for (const { table: t, columns } of systemTables(db, systemId)) {
    const shown = (edits[t.name] ?? ((c) => c))(columns.filter((c) => !c.missing_since));
    shown.forEach((c, i) => {
      const fk = keyOf(db, c);
      rows.push([
        t.database_name, t.schema_name, t.name, t.object_type, t.file_format ?? "", t.row_count ?? "", t.comment ?? "",
        c.name, i + 1, formatColumnType(c), c.is_nullable ? "yes" : "no", c.is_primary_key ? "yes" : "no",
        fk?.name ?? "", fk?.schema ?? "", fk?.table ?? "", fk?.column ?? "", "",
      ]);
    });
  }
  return toCsv(rows);
}

const q = (name: string) => `[${name}]`;

/**
 * The system's tables as SQL Server DDL (one `CREATE TABLE` each, its primary key and declared foreign keys as
 * constraints, a table's comment as `MS_Description`), each table's columns changed by `edits[tableName]`.
 */
export function ddlText(db: DevDb, systemId: Uuid, edits: Readonly<Record<string, ColumnEdit>> = {}): string {
  const out: string[] = [];
  const tables = systemTables(db, systemId);
  out.push(`USE ${q(tables[0]!.table.database_name)};`, "GO");
  for (const { table: t, columns } of tables) {
    const shown = (edits[t.name] ?? ((c) => c))(columns.filter((c) => !c.missing_since));
    const lines = shown.map((c) => `  ${q(c.name)} ${formatColumnType(c)}${c.is_nullable ? " NULL" : " NOT NULL"}`);
    const pk = shown.filter((c) => c.is_primary_key);
    if (pk.length) lines.push(`  CONSTRAINT ${q(`PK_${t.name}`)} PRIMARY KEY (${pk.map((c) => q(c.name)).join(", ")})`);
    const keys = new Map<string, { schema: string; table: string; from: string[]; to: string[] }>();
    for (const c of shown) {
      const fk = keyOf(db, c);
      if (!fk) continue;
      const k = keys.get(fk.name) ?? keys.set(fk.name, { schema: fk.schema, table: fk.table, from: [], to: [] }).get(fk.name)!;
      k.from.push(c.name);
      k.to.push(fk.column);
    }
    for (const [name, k] of keys) lines.push(`  CONSTRAINT ${q(name)} FOREIGN KEY (${k.from.map(q).join(", ")}) REFERENCES ${q(k.schema)}.${q(k.table)} (${k.to.map(q).join(", ")})`);
    out.push(`CREATE TABLE ${q(t.schema_name)}.${q(t.name)} (`, lines.join(",\n"), ");", "GO");
    if (t.comment) out.push(`EXEC sp_addextendedproperty N'MS_Description', N'${t.comment.replace(/'/g, "''")}', N'SCHEMA', N'${t.schema_name}', N'TABLE', N'${t.name}';`, "GO");
  }
  return `${out.join("\n")}\n`;
}

const EMPTY_MODEL: ImportModel = { systems: [], tables: [], columns: [], relationships: [], mappings: [], mappingInputs: [], attributes: [], entities: [] };

/**
 * A system's first import (slice 50, D-B3): its `source_import` row with the counts the engine gives the system's file
 * as a new system's (`buildPlan` on an empty workspace, `planCounts`), by `by` at `at`.
 */
export function addFirstImport(db: DevDb, i: { systemId: Uuid; channel: "file" | "query"; label: string; at: string; by: Uuid }): SourceImport {
  const system = db.source_system.find((s) => s.id === i.systemId)!;
  const read = readStandard(standardText(db, i.systemId), i.label);
  if (read.errors.length) throw new Error(`Example: ${system.name}'s first import: ${read.errors[0]}`);
  const plan = buildPlan(EMPTY_MODEL, read, { newName: system.name }, { scope: new Set(read.tables.map((t) => t.key)), compare: "schemas", renames: new Map() });
  if (plan.errors.length) throw new Error(`Example: ${system.name}'s first import: ${plan.errors[0]}`);
  const row: SourceImport = {
    id: exampleId(`import:${system.name}:first`),
    workspace_id: EXAMPLE_IDS.workspace,
    version: 1,
    created_at: i.at,
    created_by: i.by,
    updated_at: i.at,
    updated_by: i.by,
    deleted_at: null,
    source_system_id: i.systemId,
    channel: i.channel,
    source_label: read.fileName,
    ...planCounts(plan),
  };
  db.source_import.push(row);
  return row;
}
