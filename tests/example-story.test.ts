// The help's example, chapter B's story (slice 50, Help 2a; Q1, D-B1 to D-B4, D-T4): what each system's imports left, as
// the app's own engine writes it. The re-imports of 9 December run through `importSources` in the builder; this test
// says what they must leave, and replays the four first imports into an empty workspace to show that the seed's tables
// and columns of 8 December are exactly what an import of those files makes.

import { describe, expect, it } from "vitest";
import { buildExample } from "@/compose/example-seed";
import { importSources, importStateOf } from "@/domain/commands/import";
import { planFingerprint } from "@/domain/import/compare";
import { buildPlan, importSummary } from "@/domain/import/plan";
import { readStandard } from "@/domain/import/standard";
import { uuidv7 } from "@/domain/ids";
import { workspaceModelOf, type StoredRows } from "@/domain/model/workspace-model";
import type { SourceColumn, SourceTable, Workspace } from "@/domain/types";
import { EXAMPLE_IDS, EXAMPLE_PEOPLE, EXAMPLE_SOURCES_AT, exampleId } from "@/data/example/ids";
import { standardText } from "@/data/example/imports";
import { classificationIndex } from "@/domain/model/classifications";
import { dataVaultReading, readingText } from "@/domain/model/data-vault-reading";

const { db } = buildExample();
const live = <R extends { deleted_at: string | null }>(rows: readonly R[]) => rows.filter((r) => r.deleted_at === null);
const { alex } = EXAMPLE_PEOPLE;
const systemOf = (name: string) => exampleId(`system:${name}`);
const column = (key: string) => db.source_column.find((c) => c.id === exampleId(`column:${key}`))!;

describe("the example's sources (slice 50)", () => {
  it("records each system's imports by Alex, newest last here, with the engine's counts", () => {
    const imports = live(db.source_import).map((i) => [db.source_system.find((s) => s.id === i.source_system_id)!.name, i.channel, i.source_label, i.created_at, importSummary(i)]);
    expect(imports).toEqual([
      ["BOOKING", "query", "pasted query result", "2026-12-08T09:00:00.000Z", "4 new tables, 28 new columns, 2 new relationships"],
      ["FLEET", "file", "FLEET.csv", "2026-12-08T09:00:00.000Z", "2 new tables, 6 new columns"],
      ["WEATHER", "file", "weather-columns.csv", EXAMPLE_SOURCES_AT.weather, "1 new table, 7 new columns"],
      ["DOCK_FEED", "query", "pasted query result", EXAMPLE_SOURCES_AT.dockFeed, "1 new table, 6 new columns"],
      ["BOOKING", "ddl", "booking-dbo.sql (translated)", EXAMPLE_SOURCES_AT.bookingReimport, "1 new column, 1 renamed column, 1 missing from source, 2 to resolve"],
      ["FLEET", "file", "FLEET.csv", EXAMPLE_SOURCES_AT.fleetReimport, "1 changed column, 1 missing from source, 2 to resolve (2 high)"],
    ]);
    expect(live(db.source_import).every((i) => i.created_by === alex.id)).toBe(true);
  });

  it("leaves BOOKING's two and FLEET's one open changes, and FLEET's resolved retirement", () => {
    const changes = live(db.source_change).map((c) => [db.source_system.find((s) => s.id === c.source_system_id)!.name, c.kind, c.severity, c.status, c.object_label, c.detail, c.resolution]);
    expect(changes).toEqual([
      ["BOOKING", "column_left", "normal", "open", "dbo.CUSTOMER.CREATED_BY", "Not in the file. Was varchar(30).", null],
      ["BOOKING", "new_column", "normal", "open", "dbo.STATION.CAPACITY", "New in the source, int.", null],
      ["FLEET", "column_left", "high", "resolved", "Sheets.BIKE.PURCHASED", "Not in the file. Was date, with 1 mapping.", "Retired: kept as historical"],
      [
        "FLEET",
        "business_key_changed",
        "high",
        "open",
        "Sheets.BIKE.SERIAL_NO",
        "The approved mapping to Bike.serial_number went back to review: business key column changed type, varchar(16) → varchar(20).",
        null,
      ],
    ]);
    const retired = live(db.source_change).find((c) => c.status === "resolved")!;
    expect([retired.resolved_by, retired.resolved_at]).toEqual([alex.id, EXAMPLE_SOURCES_AT.retired]);
  });

  it("leaves the columns' states: renamed, new, missing, retired, the key's new type, not needed", () => {
    expect(column("station.STATION_NAME")).toMatchObject({ name: "STATION_NM", ordinal: 3 });
    const capacity = live(db.source_column).find((c) => c.name === "CAPACITY")!;
    expect(capacity).toMatchObject({ source_table_id: exampleId("table:station"), data_type: "int", ordinal: 5, missing_since: null });
    expect(column("customer.CREATED_BY")).toMatchObject({ missing_since: EXAMPLE_SOURCES_AT.bookingReimport, retired_since: null, not_needed: true });
    expect(column("bike.PURCHASED")).toMatchObject({ missing_since: EXAMPLE_SOURCES_AT.fleetReimport, retired_since: EXAMPLE_SOURCES_AT.retired });
    expect(column("bike.SERIAL_NO")).toMatchObject({ data_type: "varchar", type_length: 20 });
    expect(column("daily_weather.WIND_DIR")).toMatchObject({ not_needed: true });
    // the rename kept the mapping, which reads the same column
    const nameMapping = db.mapping.find((m) => m.id === exampleId("mapping:station.STATION_NAME>station.station_name"))!;
    expect(nameMapping).toMatchObject({ status: "approved" });
    expect(db.mapping_input.some((i) => i.mapping_id === nameMapping.id && i.source_column_id === column("station.STATION_NAME").id)).toBe(true);
  });

  it("sends Bike.serial_number's approved mapping back to review with the import's reason (D-B1)", () => {
    expect(db.mapping.find((m) => m.id === exampleId("mapping:bike.SERIAL_NO>bike.serial_number"))).toMatchObject({
      status: "review",
      approved_by: null,
      approved_at: null,
      review_reason: "business key column changed type, varchar(16) → varchar(20)",
      updated_by: alex.id,
    });
  });

  it("holds GPS data, the notes and the source comments, all from before the sign-off (D-B3, D-B4)", () => {
    const gps = live(db.classification).find((c) => c.name === "GPS data")!;
    expect(gps).toMatchObject({ code: "GPS", origin: "own", scope: "column", definition: "Latitude or longitude of a place, in decimal degrees." });
    expect(live(db.classification_link).filter((l) => l.classification_id === gps.id).map((l) => db.source_column.find((c) => c.id === l.source_column_id)!.name)).toEqual(["LAT", "LON"]);
    const rental = db.source_table.find((t) => t.id === exampleId("table:rental"))!;
    expect([rental.comment, rental.note_text]).toEqual([
      "One row per rental, written when the bike is taken.",
      "Loaded every night at 02:00 from the booking app's replica; rentals still running have END_TS empty.",
    ]);
    expect(db.source_table.find((t) => t.id === exampleId("table:customer"))!.comment).toBe("Customers with an account in the booking app.");
    expect(column("rental.STATUS_CD").note_text).toBe("Three letters; see CODE, category RENTAL_STATUS.");
    expect(db.source_table.find((t) => t.id === exampleId("table:daily_weather"))).toMatchObject({ object_type: "file", file_format: "csv" });
  });

  it("reads RENTAL, BIKE and STATION_STATUS in Data Vault 2.0 mode as B8 says (END_STATION_ID a Link key, Łukasz, 11 December 2026)", () => {
    const cls = classificationIndex(live(db.classification), live(db.classification_link));
    const reading = (key: string) => {
      const table = db.source_table.find((t) => t.id === exampleId(`table:${key}`))!;
      const name = (id: string) => db.source_table.find((t) => t.id === id)!.name;
      return dataVaultReading({ table, columns: db.source_column, relationships: db.source_relationship, relationshipColumns: db.source_relationship_column, tableName: name }, cls).map(readingText);
    };
    expect(reading("rental")).toEqual([
      "Hub on RENTAL_NO",
      "Link to CUSTOMER via CUST_ID (foreign key; not marked Link key)",
      "Link to STATION via START_STATION_ID (foreign key; not marked Link key)",
      "Link key END_STATION_ID with no relationship known: which table does it point to?",
      "Satellite with 6 descriptive columns",
    ]);
    expect(reading("bike")).toEqual(["Hub on SERIAL_NO", "Satellite with 1 descriptive column"]);
    expect(reading("station_status")).toEqual(["Satellite with 4 descriptive columns"]);
    // the Link key came with the other classifications, before the sign-off
    const lk = live(db.classification_link).find((l) => l.source_column_id === exampleId("column:rental.END_STATION_ID"))!;
    expect(lk.created_at < "2026-12-08T12:00:00.000Z").toBe(true);
  });

  // fix/help-2a-canvases (Łukasz's option (a), 11 December 2026): every term topic a canvas of its own, only its cards
  it("gives Learn: B Sources a canvas per topic, each with only its topic's cards, all from before the sign-off", () => {
    const project = db.project_canvas.filter((l) => l.project_id === EXAMPLE_IDS.project("b")).sort((a, b) => a.sort_order - b.sort_order);
    const nameOf = (i: { entity_id: string | null; source_table_id: string | null }) =>
      i.source_table_id ? db.source_table.find((t) => t.id === i.source_table_id)!.name : `${db.entity.find((e) => e.id === i.entity_id)!.name} (logical)`;
    const canvases = project.map((l) => {
      const canvas = db.canvas.find((c) => c.id === l.canvas_id)!;
      const items = live(db.canvas_item).filter((i) => i.canvas_id === canvas.id).sort((a, b) => a.y - b.y || a.x - b.x);
      expect([canvas.created_at, ...items.map((i) => i.created_at)].every((at) => at < "2026-12-08T12:00:00.000Z"), canvas.name).toBe(true);
      return [canvas.name, items.map(nameOf)];
    });
    expect(canvases).toEqual([
      ["Topic: Source systems", ["CUSTOMER", "STATION", "RENTAL", "CODE", "BIKE", "BIKE_MODEL", "DAILY_WEATHER", "STATION_STATUS"]],
      ["Topic: Re-import", ["BIKE", "Bike (logical)"]],
      ["Topic: Column states", ["CUSTOMER", "BIKE", "DAILY_WEATHER"]],
      ["Topic: Source relationships", ["CUSTOMER", "STATION", "RENTAL", "Rental (logical)"]],
      ["Topic: Classifications", ["CUSTOMER", "STATION_STATUS"]],
      ["Topic: Notes", ["RENTAL"]],
      ["Topic: Data Vault reading", ["RENTAL", "BIKE", "STATION_STATUS"]],
    ]);
  });

  it("holds 8 December's tables and columns exactly as the engine imports each system's file into an empty workspace", () => {
    const workspace = db.workspace.find((w) => w.id === EXAMPLE_IDS.workspace) as Workspace;
    const member = db.workspace_member.find((m) => m.user_id === alex.id)!;
    // an empty workspace with the example's classifications, as on 8 December before the first import
    const rows = { ...db, source_system: [], source_table: [], source_column: [], source_relationship: [], source_relationship_column: [], mapping: [], mapping_input: [], source_change: [] };
    const empty = workspaceModelOf(rows as unknown as StoredRows, EXAMPLE_IDS.workspace);
    const tableFields = (t: SourceTable) => [t.database_name, t.schema_name, t.name, t.object_type, t.file_format, t.row_count, t.comment];
    const columnFields = (c: Pick<SourceColumn, "name" | "ordinal" | "data_type" | "type_length" | "type_precision" | "type_scale" | "is_nullable" | "is_primary_key" | "is_foreign_key">) =>
      [c.name, c.ordinal, c.data_type, c.type_length, c.type_precision, c.type_scale, c.is_nullable, c.is_primary_key, c.is_foreign_key];
    for (const system of ["BOOKING", "FLEET", "WEATHER", "DOCK_FEED"]) {
      // the file as it was on 8 December: today's rows, the re-imports' changes undone
      const asImported = structuredClone(db);
      for (const c of asImported.source_column) {
        if (c.id === exampleId("column:station.STATION_NAME")) c.name = "STATION_NAME";
        if (c.id === exampleId("column:bike.SERIAL_NO")) c.type_length = 16;
        // the DDL re-import moved CREATED_AT up one place when CREATED_BY left
        if (c.id === exampleId("column:customer.CREATED_AT")) c.ordinal = 10;
        if (c.missing_since) c.missing_since = null;
      }
      asImported.source_column = asImported.source_column.filter((c) => c.name !== "CAPACITY");
      const text = standardText(asImported, systemOf(system));
      const read = readStandard(text, "first.csv");
      const state = importStateOf(empty);
      const target = { newName: system };
      const scope = read.tables.map((t) => t.key);
      const plan = buildPlan({ ...state.model, dataVault: true }, read, target, { scope: new Set(scope), compare: "schemas", renames: new Map() });
      const result = importSources({ actorId: alex.id, now: "2026-12-08T09:00:00.000Z", newId: () => uuidv7() }, { workspace, member }, state, {
        target, channel: "file", sourceLabel: "first.csv", text, scope, compare: "schemas", renames: [], fingerprint: planFingerprint(plan),
      });
      expect(result.ok, system).toBe(true);
      if (!result.ok) continue;
      const inserted = <T,>(table: string) => result.writeSet.writes.filter((w) => w.kind === "insert" && w.table === table).map((w) => (w as unknown as { row: T }).row);
      const seedTables = asImported.source_table.filter((t) => t.source_system_id === systemOf(system));
      expect(inserted<SourceTable>("source_table").map(tableFields), system).toEqual(seedTables.map(tableFields));
      const seedColumns = seedTables.flatMap((t) => asImported.source_column.filter((c) => c.source_table_id === t.id).sort((a, b) => a.ordinal - b.ordinal));
      expect(inserted<SourceColumn>("source_column").map(columnFields), system).toEqual(seedColumns.map(columnFields));
      expect(inserted<{ name: string }>("source_relationship").map((r) => r.name), system).toEqual(
        live(db.source_relationship).filter((r) => seedTables.some((t) => t.id === r.source_table_id)).map((r) => r.name),
      );
    }
  });
});
