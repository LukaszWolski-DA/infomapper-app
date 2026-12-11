// The help's example after the baseline "Stage 1 sign-off" (slice 50, Help 2a; D-B1 to D-B3, D-T4): what Alex did on 9
// December. His two model changes of fix/help-1-content (Customer.phone with its mapping, Rental.status's rule rewritten
// with CODE's columns as inputs, both In review), then BOOKING's re-import (a DDL script of the whole schema dbo:
// STATION_NAME renamed STATION_NM, STATION.CAPACITY new, CUSTOMER.CREATED_BY gone) and FLEET's (InfoMapper's standard:
// BIKE.SERIAL_NO varchar(16) → varchar(20), BIKE.PURCHASED gone), both run through the app's own command
// (`importSources`), and the retirement of PURCHASED through `retireChange`, as the upload route and the change card run
// them. Each command has a fixed context (Alex, a fixed time, ids from `exampleId`), so every build is the same; its rows
// go into the file without change events, as the seed's other rows.

import type { CommandContext, Write } from "@/domain/changes";
import { importSources, importStateOf } from "@/domain/commands/import";
import { retireChange } from "@/domain/commands/source-change";
import { planFingerprint } from "@/domain/import/compare";
import { readDdl } from "@/domain/import/ddl";
import { buildPlan } from "@/domain/import/plan";
import { readStandard, type StandardRead } from "@/domain/import/standard";
import type { WorkspaceAccess } from "@/domain/permissions";
import { workspaceModelOf, type StoredRows } from "@/domain/model/workspace-model";
import type { Workspace } from "@/domain/types";
import type { DevDb } from "../local/schema";
import { EXAMPLE_CHANGED_AT, EXAMPLE_IDS, EXAMPLE_PEOPLE, EXAMPLE_SOURCES_AT, exampleId } from "./ids";
import { ddlText, standardText, type ColumnEdit } from "./imports";
import { ADDED_AFTER_SIGN_OFF, addExampleMapping, ATTRIBUTES, exampleAttribute, REWRITTEN_AFTER_SIGN_OFF, std } from "./seed";

const WS = EXAMPLE_IDS.workspace;
const ALEX = EXAMPLE_PEOPLE.alex.id;

/** The re-imports' files (slice 50, Q1): BOOKING's DDL script and FLEET's standard file, and what they change. */
export const REIMPORTS = {
  booking: { system: "BOOKING", label: "booking-dbo.sql", at: EXAMPLE_SOURCES_AT.bookingReimport },
  fleet: { system: "FLEET", label: "FLEET.csv", at: EXAMPLE_SOURCES_AT.fleetReimport },
} as const;

const BOOKING_EDITS: Record<string, ColumnEdit> = {
  STATION: (cols) => [
    ...cols.map((c) => (c.name === "STATION_NAME" ? { ...c, id: undefined, name: "STATION_NM" } : c)),
    { name: "CAPACITY", data_type: "int", type_length: null, type_precision: null, type_scale: null, is_nullable: true, is_primary_key: false },
  ],
  CUSTOMER: (cols) => cols.filter((c) => c.name !== "CREATED_BY"),
};
const FLEET_EDITS: Record<string, ColumnEdit> = {
  BIKE: (cols) => cols.filter((c) => c.name !== "PURCHASED").map((c) => (c.name === "SERIAL_NO" ? { ...c, type_length: 20 } : c)),
};

/** A command's fixed context: Alex at `at`, its ids `exampleId("{prefix}:{n}")`. */
function contextOf(prefix: string, at: string): CommandContext {
  let n = 0;
  return { actorId: ALEX, now: at, newId: () => exampleId(`${prefix}:${n++}`) };
}

function accessOf(db: DevDb): WorkspaceAccess {
  const workspace = db.workspace.find((w) => w.id === WS) as Workspace;
  const member = db.workspace_member.find((m) => m.workspace_id === WS && m.user_id === ALEX) ?? null;
  return { workspace, member };
}

/** A write set's rows put into the file (no change events): inserts added, updates replacing the row by its id. */
function applyWrites(db: DevDb, writes: readonly Write[]): void {
  const rows = db as unknown as Record<string, { id?: string }[]>;
  for (const w of writes) {
    const table = rows[w.table];
    if (!table) throw new Error(`Example: no table ${w.table}`);
    if (w.kind === "insert") table.push(w.row as { id?: string });
    else if (w.kind === "update") {
      const i = table.findIndex((r) => r.id === (w.row as { id?: string }).id);
      if (i < 0) throw new Error(`Example: no ${w.table} row to update`);
      table[i] = w.row as { id?: string };
    } else throw new Error(`Example: a re-import removed a row of ${w.table}`);
  }
}

const modelOf = (db: DevDb) => workspaceModelOf(db as unknown as StoredRows, WS);
const liveChanges = (db: DevDb) => db.source_change.filter((c) => c.workspace_id === WS && c.deleted_at === null);

/** One re-import through `importSources`, scope the whole file, missing judged in the imported schemas. */
function reimport(db: DevDb, key: keyof typeof REIMPORTS): void {
  const r = REIMPORTS[key];
  const systemId = exampleId(`system:${r.system}`);
  const channel = key === "booking" ? ("ddl" as const) : ("file" as const);
  const text = key === "booking" ? ddlText(db, systemId, BOOKING_EDITS) : standardText(db, systemId, FLEET_EDITS);
  const read: StandardRead = channel === "ddl" ? readDdl(text, { fileName: r.label }).read : readStandard(text, r.label);
  if (read.errors.length) throw new Error(`Example: ${r.system}'s re-import: ${read.errors[0]}`);
  const access = accessOf(db);
  const state = importStateOf(modelOf(db), liveChanges(db), access.workspace.dv2_mode);
  const scope = read.tables.map((t) => t.key);
  const target = { systemId };
  // the review's plan: the rename it suggests (same position and type) taken as offered
  const plan = buildPlan({ ...state.model, dataVault: access.workspace.dv2_mode }, read, target, { scope: new Set(scope), compare: "schemas", renames: new Map() });
  const result = importSources(contextOf(`reimport:${r.system}`, r.at), access, state, {
    target,
    channel,
    sourceLabel: r.label,
    text,
    scope,
    compare: "schemas",
    renames: [],
    fingerprint: planFingerprint(plan),
  });
  if (!result.ok) throw new Error(`Example: ${r.system}'s re-import: ${result.error.message}`);
  applyWrites(db, result.writeSet.writes);
}

/** Alex settles BIKE.PURCHASED's change with "Retire: keep as historical" (D-B2). */
function retirePurchased(db: DevDb): void {
  const column = exampleId("column:bike.PURCHASED");
  const change = liveChanges(db).find((c) => c.kind === "column_left" && c.source_column_id === column && c.status === "open");
  if (!change) throw new Error("Example: no open change on BIKE.PURCHASED");
  const m = modelOf(db);
  const state = { tables: m.sourceTables, columns: m.sourceColumns, mappings: m.mappings, mappingInputs: m.mappingInputs, attributes: m.attributes, entities: m.entities, changes: liveChanges(db) };
  const result = retireChange(contextOf("retire:PURCHASED", EXAMPLE_SOURCES_AT.retired), accessOf(db), state, { changeId: change.id, expectedVersion: change.version });
  if (!result.ok) throw new Error(`Example: retiring BIKE.PURCHASED: ${result.error.message}`);
  applyWrites(db, result.writeSet.writes);
}

/** Alex's two model changes after the sign-off (fix/help-1-content, B1), at `EXAMPLE_CHANGED_AT`, both In review. */
function alexsModelChanges(db: DevDb): void {
  const phoneIndex = ATTRIBUTES.customer!.findIndex(([name]) => `attribute:customer.${name}` === ADDED_AFTER_SIGN_OFF.attribute);
  db.attribute.push(exampleAttribute("customer", phoneIndex, EXAMPLE_CHANGED_AT));
  addExampleMapping(db, ["customer", "PHONE", "customer", "phone", "review"], EXAMPLE_CHANGED_AT);

  // approved by Sam, then the rule rewritten by Alex with CODE's columns as inputs: back to review (D-51), its third version
  const key = REWRITTEN_AFTER_SIGN_OFF.mapping;
  const status = db.mapping.find((x) => x.id === exampleId(key));
  if (!status) throw new Error("Example: no Rental.status mapping");
  Object.assign(status, { version: 3, updated_at: EXAMPLE_CHANGED_AT, updated_by: ALEX, status: "review", approved_by: null, approved_at: null, rule_expression: REWRITTEN_AFTER_SIGN_OFF.newRule });
  REWRITTEN_AFTER_SIGN_OFF.addedInputs.forEach((col, i) =>
    db.mapping_input.push({ ...std(`${key}#${i + 1}`, ALEX, EXAMPLE_CHANGED_AT), mapping_id: exampleId(key), source_column_id: exampleId(`column:${col}`), sort_order: i + 1 }),
  );
}

/** What came after the sign-off, in order (slice 50, D-B3): Alex's model changes, the two re-imports, the retirement. */
export function addExampleLaterChanges(db: DevDb): void {
  alexsModelChanges(db);
  reimport(db, "booking");
  reimport(db, "fleet");
  retirePurchased(db);
}
