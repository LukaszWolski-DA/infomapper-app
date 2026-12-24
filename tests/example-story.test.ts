// The help's example, chapter B's story (slice 50, Help 2a; Q1, D-B1 to D-B4, D-T4): what each system's imports left, as
// the app's own engine writes it. The re-imports of 9 December run through `importSources` in the builder; this test
// says what they must leave, and replays the four first imports into an empty workspace to show that the seed's tables
// and columns of 8 December are exactly what an import of those files makes.

import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildExample } from "@/compose/example-seed";
import { importSources, importStateOf } from "@/domain/commands/import";
import { planFingerprint } from "@/domain/import/compare";
import { buildPlan, importSummary } from "@/domain/import/plan";
import { readStandard } from "@/domain/import/standard";
import { uuidv7 } from "@/domain/ids";
import { workspaceModelOf, type StoredRows } from "@/domain/model/workspace-model";
import type { SourceColumn, SourceTable, Workspace } from "@/domain/types";
import { EXAMPLE_BASELINE, EXAMPLE_HANDOVER, EXAMPLE_IDS, EXAMPLE_MODEL_AT, EXAMPLE_PEOPLE, EXAMPLE_SOURCES_AT, exampleId } from "@/data/example/ids";
import { EXAMPLE_CANVAS_LAYOUT, EXAMPLE_NAMING_CONVENTIONS, EXAMPLE_TWO_ROW_CANVASES, REPORT_RULES } from "@/data/example/seed";
import { FOLLOWED_COLUMNS } from "@/domain/model/copies";
import { relationshipSentences } from "@/domain/model/relationship-sentences";
import { checkMappingTypes } from "@/domain/model/type-check";
import { standardText } from "@/data/example/imports";
import { classificationIndex } from "@/domain/model/classifications";
import { dataVaultReading, readingText } from "@/domain/model/data-vault-reading";
import { cubeIndex, factHints, usedBy } from "@/modules/infocube/domain/keys";
import { busMatrix } from "@/modules/infocube/domain/bus-matrix";
import { cubeTitle, typeContext } from "@/modules/infocube/domain/view";
import { unknownValueOf } from "@/modules/infocube/domain/unknown-member";
import type { InfoCubeDb } from "@/modules/infocube/data/tables";
import { buildRequirementIndex } from "@/domain/model/requirement-index";
import { canBeParent, GAP_REASONS, KIND_NAMES, STATUS_NAMES } from "@/domain/model/requirements";
import { requirementFocusLit, targetLit } from "@/domain/model/lit";
import { liveMembership } from "@/domain/model/live";
import { isMisplaced } from "@/domain/model/frames";
import { namesControl } from "@/domain/model/aliases";
import { cardHeightFor } from "@/domain/model/card-size";
import { outlinePages } from "@/domain/document/page";
import { figureBoxOf } from "@/domain/document/figure";
import { STORE_SCHEMA } from "@/compose/tables";
import { documentModel } from "@/compose/document-model";
import { DOCUMENT_SECTION_TYPES, documentStateFor } from "@/compose/documents";
import { exampleStore } from "@/data/example/store";
import { buildDocument } from "@/modules/infodocumenter/domain/document";
import { EXAMPLE_DOCUMENTS } from "@/modules/infodocumenter/data/example";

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
      ["FLEET", "file", "FLEET.csv", "2026-12-08T09:00:00.000Z", "4 new tables, 17 new columns"],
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
      // slice 52 (D-E5): RENTAL between the tables its keys point to; STATION under RENTAL on Topic: Source relationships
      ["Topic: Source systems", ["CUSTOMER", "RENTAL", "STATION", "CODE", "BIKE", "BIKE_MODEL", "DAILY_WEATHER", "STATION_STATUS"]],
      ["Topic: Re-import", ["BIKE", "Bike (logical)"]],
      ["Topic: Column states", ["CUSTOMER", "BIKE", "DAILY_WEATHER"]],
      ["Topic: Source relationships", ["CUSTOMER", "RENTAL", "Rental (logical)", "STATION"]],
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

// Chapter C's story (slice 51, Help 2b; D-C1 to D-C11, D-T1 to D-T3): hand-written rows before the sign-off, checked here by
// the domain's own rules: copies follow their originals, every mapping's type check passes, the sentences, the dates.
describe("the example's logical model (slice 51)", () => {
  const model = workspaceModelOf(db as unknown as StoredRows, EXAMPLE_IDS.workspace);
  const logical = model.entities.filter((e) => e.model_level === "logical");
  const logicalIds = new Set(logical.map((e) => e.id));
  const attrs = model.attributes.filter((a) => logicalIds.has(a.entity_id));
  const entityNamed = (name: string) => logical.find((e) => e.name === name)!;
  const attr = (entity: string, name: string) => attrs.find((a) => a.entity_id === entityNamed(entity).id && a.name === name)!;
  const before = (at: string) => at < EXAMPLE_BASELINE.at;

  it("gives every concept, logical entity and attribute a definition, in the accepted words where C1 and C2 quote them (D-C1)", () => {
    expect(model.concepts.every((c) => c.description_text)).toBe(true);
    expect(logical.every((e) => e.definition_text)).toBe(true);
    // slice 66 (D-S9): one without, on purpose, the line of the guide «Not finished yet»
    expect(attrs.filter((a) => !a.definition_text).map((a) => a.name)).toEqual(["wind_speed_kmh"]);
    expect(model.concepts.find((c) => c.name === "Customer")!.description_text).toMatch(/^People who hold an account and rent bikes/);
    expect(entityNamed("Rental").definition_text).toBe("One hire of one bike by one customer, from taking it at a station to returning it.");
  });

  it("gives every string a length and every decimal a precision, by the mapped column (D-T2); geo_point a custom type", () => {
    expect(attrs.filter((a) => a.data_type === "string" && a.type_length === null).map((a) => a.name)).toEqual([]);
    expect(attrs.filter((a) => a.data_type === "decimal" && a.type_precision === null).map((a) => a.name)).toEqual([]);
    expect(attr("Customer", "email")).toMatchObject({ data_type: "string", type_length: 120, is_pii: true });
    expect(attr("Rental", "price")).toMatchObject({ data_type: "decimal", type_precision: 8, type_scale: 2 });
    expect(attr("Bike", "serial_number")).toMatchObject({ type_length: 20 });
    expect(attr("Station", "geo_point")).toMatchObject({ data_type: "custom", custom_type: "geography" });
    // slice 52: fed only by Alex's two Drafts (chapter D's story below)
    expect(model.mappings.filter((m) => m.attribute_id === attr("Station", "geo_point").id).map((m) => m.status)).toEqual(["draft", "draft"]);
  });

  it("passes every mapping's type check, before and after the re-imports, but the two Drafts of slice 52", () => {
    const column = new Map(model.sourceColumns.map((c) => [c.id, c]));
    const attribute = new Map(model.attributes.map((a) => [a.id, a]));
    const failing = model.mappings
      .map((m) => ({ m, check: checkMappingTypes(m, attribute.get(m.attribute_id)!, model.mappingInputs.filter((i) => i.mapping_id === m.id).map((i) => column.get(i.source_column_id)!)) }))
      .filter((x) => !x.check.ok && x.m.attribute_id !== attr("Station", "geo_point").id)
      .map((x) => x.check.message);
    expect(failing).toEqual([]);
    const email = model.mappings.find((m) => m.attribute_id === attr("Customer", "email").id)!;
    expect(checkMappingTypes(email, attr("Customer", "email"), [column.get(exampleId("column:customer.EMAIL"))!]).message).toBe("varchar(120) fits string(120).");
  });

  it("keeps every copy in step with its original; a key's copy is a foreign key, a business key's is not (C4, D-C2)", () => {
    const byId = new Map(model.attributes.map((a) => [a.id, a]));
    for (const copy of attrs.filter((a) => a.copied_from_attribute_id)) {
      const original = byId.get(copy.copied_from_attribute_id!)!;
      for (const k of FOLLOWED_COLUMNS) expect(copy[k], `${copy.name}.${k}`).toEqual(original[k]);
      expect(copy.is_foreign_key, copy.name).toBe(original.is_primary_key);
      expect(copy.is_business_key, copy.name).toBe(false);
    }
    expect(attr("City Mobility Report", "station_code").copied_from_attribute_id).toBe(attr("Station", "station_code").id);
    expect(attr("City Mobility Report", "station_id").copied_from_attribute_id).toBe(attr("Station", "station_id").id);
    expect(attr("Customer", "referred_by")).toMatchObject({ copied_from_attribute_id: attr("Customer", "customer_id").id, is_foreign_key: true });
  });

  it("reads the relationships as C6, C7 and C8 quote them", () => {
    const sentences = (key: string) => {
      const r = model.relationships.find((x) => x.id === exampleId(`relationship:${key}`))!;
      const name = (id: string) => model.entities.find((e) => e.id === id)!.name;
      return relationshipSentences(r, name(r.from_entity_id), name(r.to_entity_id));
    };
    expect(sentences("cust-rental")).toEqual(["Each Customer rents zero or more Rental.", "Each Rental belongs to exactly one Customer."]);
    expect(sentences("start")).toEqual(["Each Station starts zero or more Rental.", "Each Rental belongs to exactly one Station as Start station."]);
    expect(sentences("referral")).toEqual(["Each Customer refers zero or more Customer as Referred customer.", "Each Customer belongs to zero or one Customer as Referrer."]);
    expect(sentences("station-report")).toEqual(["Each Station is reported in zero or more City Mobility Report.", "Each City Mobility Report belongs to exactly one Station."]);
  });

  it("holds Weather and City Mobility Report with their stereotypes, sources and the one mapping in review (C9, C10)", () => {
    expect([entityNamed("Weather").stereotype, entityNamed("City Mobility Report").stereotype]).toEqual(["context", "informative"]);
    const inputsOf = (a: string, e: string) => {
      const m = model.mappings.find((x) => x.attribute_id === attr(e, a).id)!;
      const names = model.mappingInputs.filter((i) => i.mapping_id === m.id).sort((x, y) => x.sort_order - y.sort_order).map((i) => model.sourceColumns.find((c) => c.id === i.source_column_id)!.name);
      return [m.status, m.kind, names.join(" ")];
    };
    expect(["obs_date", "district", "temp_min_c", "temp_max_c", "precip_mm", "wind_speed_kmh"].map((a) => inputsOf(a, "Weather"))).toEqual(
      ["OBS_DATE", "DISTRICT", "TEMP_MIN_C", "TEMP_MAX_C", "PRECIP_MM", "WIND_SPEED_KMH"].map((c) => ["approved", "direct", c]),
    );
    expect(["rentals", "revenue", "avg_bikes_docked", "rainy_days"].map((a) => inputsOf(a, "City Mobility Report"))).toEqual([
      ["approved", "transform", "START_STATION_ID START_TS"],
      ["approved", "transform", "START_STATION_ID START_TS PRICE"],
      ["approved", "transform", "STATION_CD TS BIKES_DOCKED"],
      ["review", "transform", "OBS_DATE DISTRICT PRECIP_MM DISTRICT"],
    ]);
    expect(model.mappings.find((m) => m.attribute_id === attr("City Mobility Report", "rentals").id)!.rule_expression).toBe(REPORT_RULES.rentals);
    expect(attrs.some((a) => a.name === "permit_number")).toBe(false);
  });

  it("shows aliases on Topic: Aliases and (slice 56) Topic: Names on a canvas only, and holds the naming conventions (C5, C11)", () => {
    expect([entityNamed("Customer").alias, entityNamed("Station").alias, attr("Rental", "duration_min").alias]).toEqual(["Rider", "Dock", "Ride time (min)"]);
    expect(db.canvas.filter((c) => c.entity_names === "alias" || c.attribute_names === "alias").map((c) => c.name)).toEqual(["Topic: Aliases", "Topic: Names on a canvas"]);
    expect(db.workspace[0]!.naming_conventions).toBe(EXAMPLE_NAMING_CONVENTIONS);
  });

  it("writes everything of chapter C before the sign-off, and each canvas holds its layout's cards in one row (Topic: Informative entity and Topic: Concepts in two)", () => {
    const projectC = exampleId("project:c");
    const canvases = db.project_canvas.filter((l) => l.project_id === projectC).map((l) => l.canvas_id);
    const rows = [
      ...logical, ...attrs.filter((a) => a.id !== exampleId("attribute:customer.phone")), ...model.relationships,
      ...db.canvas.filter((c) => canvases.includes(c.id)), ...db.canvas_item.filter((i) => canvases.includes(i.canvas_id)),
      ...model.mappings.filter((m) => logicalIds.has(model.attributes.find((a) => a.id === m.attribute_id)!.entity_id) && m.attribute_id !== exampleId("attribute:customer.phone") && !["mapping:rental.STATUS_CD>rental.status", "mapping:bike.SERIAL_NO>bike.serial_number"].map(exampleId).includes(m.id)),
    ];
    expect(rows.filter((r) => !before(r.created_at) || !before(r.updated_at)).map((r) => r.id)).toEqual([]);
    expect(before(db.workspace[0]!.updated_at)).toBe(true);
    for (const key of ["concepts", "entities", "attributes", "copy", "aliases", "lrels", "lroles", "self", "context", "informative"] as const) {
      const layout = EXAMPLE_CANVAS_LAYOUT[key];
      const items = db.canvas_item.filter((i) => i.canvas_id === EXAMPLE_IDS.canvas(key));
      expect(items.map((i) => i.entity_id ?? i.source_table_id).sort(), key).toEqual(
        [...Object.keys(layout.entities ?? {}).map((k) => exampleId(`entity:${k}`)), ...Object.keys(layout.tables ?? {}).map((k) => exampleId(`table:${k}`))].sort(),
      );
      // slice 52 (D-E5): Topic: Concepts in two rows too
      expect(new Set(items.map((i) => i.y)).size, key).toBe(key in EXAMPLE_TWO_ROW_CANVASES ? 2 : 1);
    }
    expect(db.canvas_item.filter((i) => i.canvas_id === EXAMPLE_IDS.canvas("entities")).map((i) => db.entity.find((e) => e.id === i.entity_id)!.stereotype)).toEqual(["object", "link", "dictionary", "context", "informative"]);
  });
});

// Chapter D's story (slice 52, Help 2c; D-D1, D-E2, D-T1): Alex's first try at Station.geo_point, two Drafts with a type
// problem and a Note, written before the sign-off, checked by the domain's own rules.
describe("the example's mappings (slice 52)", () => {
  const model = workspaceModelOf(db as unknown as StoredRows, EXAMPLE_IDS.workspace);
  const geo = exampleId("attribute:station.geo_point");
  const drafts = model.mappings.filter((m) => m.attribute_id === geo);
  const inputsOf = (id: string) => model.mappingInputs.filter((i) => i.mapping_id === id).map((i) => model.sourceColumns.find((c) => c.id === i.source_column_id)!);

  it("holds two Draft direct copies from STATION_STATUS.LAT and LON into Station.geo_point, by Alex, never approved", () => {
    expect(drafts.map((m) => [inputsOf(m.id).map((c) => c.name), m.kind, m.status, m.created_by, m.approved_by, m.version])).toEqual([
      [["LAT"], "direct", "draft", alex.id, null, 1],
      [["LON"], "direct", "draft", alex.id, null, 1],
    ]);
    expect(model.mappings.filter((m) => m.status === "draft")).toHaveLength(2);
  });

  it("gives each a type problem in the app's words (D3)", () => {
    const geoPoint = model.attributes.find((a) => a.id === geo)!;
    for (const m of drafts) {
      expect(checkMappingTypes(m, geoPoint, inputsOf(m.id)).message).toBe("numeric(9,6) does not fit geography. Add a transformation rule or change the attribute's data type.");
    }
  });

  it("writes the Note on LAT's only, the file's text (D5)", () => {
    expect(drafts.map((m) => m.note_text)).toEqual([
      "First try. LAT and LON are two halves of one point: merge them into one transformation once the dock feed's coordinate system is confirmed.",
      null,
    ]);
  });

  it("dates them after DOCK_FEED's import and before the sign-off (D-T1)", () => {
    for (const m of drafts) {
      expect([m.created_at, m.updated_at]).toEqual([EXAMPLE_MODEL_AT.drafts, EXAMPLE_MODEL_AT.drafts]);
      expect(m.created_at > EXAMPLE_SOURCES_AT.dockFeed && m.created_at < EXAMPLE_BASELINE.at).toBe(true);
    }
    expect(model.attributes.find((a) => a.id === geo)!.definition_text).toBe("Where the station stands on the map.");
  });

  it("gives Learn: D Mappings its eight canvases, the five new ones from before the sign-off, each with its layout's cards in one row", () => {
    for (const key of ["combined", "statuses", "typecheck", "sentback", "mapnotes"] as const) {
      const layout = EXAMPLE_CANVAS_LAYOUT[key];
      const canvas = db.canvas.find((c) => c.id === EXAMPLE_IDS.canvas(key))!;
      const items = db.canvas_item.filter((i) => i.canvas_id === canvas.id);
      expect([canvas.created_at, ...items.map((i) => i.created_at)].every((at) => at < EXAMPLE_BASELINE.at), key).toBe(true);
      expect(items.map((i) => i.entity_id ?? i.source_table_id).sort(), key).toEqual(
        [...Object.keys(layout.entities ?? {}).map((k) => exampleId(`entity:${k}`)), ...Object.keys(layout.tables ?? {}).map((k) => exampleId(`table:${k}`))].sort(),
      );
      expect(new Set(items.map((i) => i.y)).size, key).toBe(1);
    }
  });
});

// Chapter G's sources and logical model (slice 53, Help 3, step 2a; D-G6, D-H1, D-T1, D-T2): what the new facts of step 2b
// are built on, since a star reads the logical model only. FLEET's two new sheets are in both of its imports (the first
// import's counts above; the re-import's lines unchanged), and every row is from before the sign-off.
describe("the example's sources and logical entities for chapter G (slice 53)", () => {
  const model = workspaceModelOf(db as unknown as StoredRows, EXAMPLE_IDS.workspace);
  const entityNamed = (name: string) => model.entities.find((e) => e.name === name && e.model_level === "logical")!;
  const tableNamed = (name: string) => model.sourceTables.find((t) => t.name === name)!;
  const NEW = ["Station Status", "Bike Repair", "Maintenance Visit"] as const;
  const conceptOf = (id: string) => model.concepts.find((c) => c.id === id)!.name;
  const attributesOf = (entity: string) => model.attributes.filter((a) => a.entity_id === entityNamed(entity).id).sort((a, b) => a.sort_order - b.sort_order);
  const mappingsInto = (entity: string) => {
    const ids = new Set(attributesOf(entity).map((a) => a.id));
    return model.mappings.filter((m) => ids.has(m.attribute_id));
  };

  it("holds REPAIR and VISIT in FLEET.xlsx's Sheets with the columns D-T2 gives, written with FLEET's first import", () => {
    const columns = (table: string) => model.sourceColumns.filter((c) => c.source_table_id === tableNamed(table).id).sort((a, b) => a.ordinal - b.ordinal).map((c) => `${c.name} ${c.data_type}${c.type_length ? `(${c.type_length})` : ""}${c.type_precision ? `(${c.type_precision},${c.type_scale})` : ""}${c.is_primary_key ? " PK" : ""}`);
    const firstImport = db.source_import.filter((i) => i.source_system_id === systemOf("FLEET")).sort((a, b) => a.created_at.localeCompare(b.created_at))[0]!;
    for (const t of ["REPAIR", "VISIT"]) {
      expect(tableNamed(t)).toMatchObject({ source_system_id: systemOf("FLEET"), database_name: "FLEET.xlsx", schema_name: "Sheets", created_at: firstImport.created_at });
    }
    expect(columns("REPAIR")).toEqual(["REPAIR_ID varchar(10) PK", "SERIAL_NO varchar(20)", "REPORTED_ON date", "REPAIRED_ON date", "BACK_IN_FLEET_ON date", "FAULT nvarchar(80)", "COST_EUR decimal(8,2)"]);
    expect(columns("VISIT")).toEqual(["VISIT_ID varchar(10) PK", "STATION_CD varchar(6)", "VISIT_DATE date", "VISIT_TYPE varchar(12)"]);
    // the re-import of 9 December reads them unchanged: nothing of REPAIR or VISIT is missing, changed or to resolve
    const ids = new Set(["REPAIR", "VISIT"].map((t) => tableNamed(t).id));
    expect(model.sourceColumns.filter((c) => ids.has(c.source_table_id) && (c.missing_since || c.retired_since))).toEqual([]);
    expect(live(db.source_change).filter((c) => (c.source_table_id && ids.has(c.source_table_id)) || model.sourceColumns.some((x) => x.id === c.source_column_id && ids.has(x.source_table_id)))).toEqual([]);
  });

  it("holds Station Status (Context, Stations), Bike Repair (Object, Fleet) and Maintenance Visit (Object, Stations) with their attributes (D-G6, D-H6)", () => {
    expect(NEW.map((n) => [n, entityNamed(n).stereotype, conceptOf(entityNamed(n).concept_id)])).toEqual([
      ["Station Status", "context", "Stations"],
      ["Bike Repair", "object", "Fleet"],
      ["Maintenance Visit", "object", "Stations"],
    ]);
    expect(attributesOf("Station Status").map((a) => a.name)).toEqual(["station_id", "observed_at", "bikes_docked", "docks_free"]);
    expect(attributesOf("Bike Repair").map((a) => a.name)).toEqual(["repair_id", "serial_number", "reported_on", "repaired_on", "back_in_fleet_on", "fault", "cost"]);
    expect(attributesOf("Maintenance Visit").map((a) => a.name)).toEqual(["visit_id", "station_id", "visit_date", "visit_type"]);
    expect(attributesOf("Station Status").filter((a) => a.is_primary_key).map((a) => a.name)).toEqual(["station_id", "observed_at"]);
  });

  it("copies each one's key from Station or Bike, the primary key, so the relationship has its copied key (D-H1)", () => {
    const station = model.attributes.find((a) => a.id === exampleId("attribute:station.station_id"))!;
    const bike = model.attributes.find((a) => a.id === exampleId("attribute:bike.serial_number"))!;
    expect(attributesOf("Station Status")[0]).toMatchObject({ copied_from_attribute_id: station.id, is_foreign_key: true, data_type: "integer" });
    expect(attributesOf("Maintenance Visit")[1]).toMatchObject({ copied_from_attribute_id: station.id, is_foreign_key: true });
    expect(attributesOf("Bike Repair")[1]).toMatchObject({ copied_from_attribute_id: bike.id, is_foreign_key: true, type_length: 20 });
    const sentences = (key: string) => {
      const r = model.relationships.find((x) => x.id === exampleId(`relationship:${key}`))!;
      const name = (id: string) => model.entities.find((e) => e.id === id)!.name;
      return relationshipSentences(r, name(r.from_entity_id), name(r.to_entity_id))[0];
    };
    expect(["station-status", "bike-repair", "station-visit"].map(sentences)).toEqual([
      "Each Station reports on zero or more Station Status.",
      "Each Bike is repaired in zero or more Bike Repair.",
      "Each Station is visited in zero or more Maintenance Visit.",
    ]);
  });

  it("maps every column of REPAIR, VISIT and STATION_STATUS's status into them, approved by Sam; a station's id by its code", () => {
    const inputs = (id: string) => model.mappingInputs.filter((i) => i.mapping_id === id).sort((a, b) => a.sort_order - b.sort_order).map((i) => {
      const c = model.sourceColumns.find((x) => x.id === i.source_column_id)!;
      return `${model.sourceTables.find((t) => t.id === c.source_table_id)!.name}.${c.name}`;
    });
    const all = NEW.flatMap((n) => mappingsInto(n));
    expect(all).toHaveLength(15);
    for (const m of all) expect([m.status, m.created_by, m.approved_by]).toEqual(["approved", alex.id, EXAMPLE_PEOPLE.sam.id]);
    const lookups = all.filter((m) => m.kind === "transform");
    expect(lookups.map((m) => [m.rule_expression, inputs(m.id)])).toEqual([
      ["Look up STATION_ID in STATION by STATION_CD", ["STATION_STATUS.STATION_CD", "STATION.STATION_CD", "STATION.STATION_ID"]],
      ["Look up STATION_ID in STATION by STATION_CD", ["VISIT.STATION_CD", "STATION.STATION_CD", "STATION.STATION_ID"]],
    ]);
    const read = new Set(model.mappingInputs.map((i) => i.source_column_id));
    for (const t of ["REPAIR", "VISIT", "STATION_STATUS"]) {
      expect(model.sourceColumns.filter((c) => c.source_table_id === tableNamed(t).id && !read.has(c.id)).map((c) => c.name), t).toEqual([]);
    }
  });

  it("writes Station Status after DOCK_FEED's import, the other two with the model, and every approval before the sign-off (D-T1)", () => {
    expect(entityNamed("Station Status").created_at).toBe(EXAMPLE_MODEL_AT.stationStatus);
    expect(EXAMPLE_MODEL_AT.stationStatus > EXAMPLE_SOURCES_AT.dockFeed).toBe(true);
    for (const n of NEW) {
      for (const row of [entityNamed(n), ...attributesOf(n), ...mappingsInto(n)]) expect(row.updated_at < EXAMPLE_BASELINE.at, n).toBe(true);
      for (const m of mappingsInto(n)) expect(m.approved_at! >= m.created_at, n).toBe(true);
    }
  });
});

// Chapter G's star (slice 53, Help 3, step 2b; D-G1 to D-G7, D-H2, D-H3, D-H6, D-H9, D-H11, D-T1): the four new facts, the
// junk dimension, the outrigger and Dim Date's unknown member, read by InfoCube's own rules, all before the sign-off.
describe("the example's star for chapter G (slice 53)", () => {
  const model = workspaceModelOf(db as unknown as StoredRows, EXAMPLE_IDS.workspace);
  const cube = db as unknown as InfoCubeDb;
  const index = cubeIndex({ entities: model.entities, attributes: model.attributes, relationships: model.relationships, cubeEntities: cube.cube_entity, cubeMeasures: cube.cube_measure, cubeKeys: cube.cube_key, cubeAttributes: cube.cube_attribute });
  const x = typeContext(cube.cube_entity, model.relationships, model.entities);
  const named = (name: string) => model.entities.find((e) => e.name === name && e.model_level === "dimensional")!;
  const facts = ["Fact Rental", "Fact Station Availability", "Fact Bike Repair", "Fact Maintenance Visit", "Fact Rental Monthly"];
  const role = (name: string) => cubeTitle(index.cubeOf(named(name).id)!, x);
  const attr = (entity: string, name: string) => model.attributes.find((a) => a.entity_id === named(entity).id && a.name === name)!;

  it("gives every fact a grain and no hint (G7 to G10: nothing to check)", () => {
    for (const f of facts) {
      expect(index.cubeOf(named(f).id)!.grain, f).toBeTruthy();
      expect(factHints(index, named(f).id).map((h) => h.text), f).toEqual([]);
    }
  });

  it("names each fact's and dimension's role on its card and in its title (G5 to G10)", () => {
    expect(["Fact Station Availability", "Fact Bike Repair", "Fact Maintenance Visit", "Fact Rental Monthly", "Dim Rental Flags", "Dim Date"].map((n) => [n, role(n).short, role(n).long])).toEqual([
      ["Fact Station Availability", "Fact · Snapshot", "Periodic snapshot fact"],
      ["Fact Bike Repair", "Fact · Accumulating", "Accumulating snapshot fact"],
      ["Fact Maintenance Visit", "Fact · Factless", "Transaction fact, factless"],
      ["Fact Rental Monthly", "Fact · Aggregate", "Transaction fact, aggregate of Fact Rental"],
      ["Dim Rental Flags", "Dimension · Junk", "Junk dimension"],
      ["Dim Date", "Dimension · Outrigger", "Dimension, outrigger of Dim Customer"],
    ]);
    expect(x.outriggers.outs(named("Dim Customer").id)).toEqual([named("Dim Date").id]);
    expect(x.aggregates.aggregatesOf(named("Fact Rental").id)).toEqual([named("Fact Rental Monthly").id]);
  });

  it("lists Dim Date's users, one row per role, and the outrigger's role «Account opened» (G5, D-H11)", () => {
    expect(usedBy(index, named("Dim Date").id, model.relationships).map((k) => `${index.nameOf(k.factId)} as ${k.role}: ${k.key?.name}`)).toEqual([
      "Fact Rental as Start date: start_date_key",
      "Fact Rental as End date: end_date_key",
      "Fact Bike Repair as Reported: reported_date_key",
      "Fact Bike Repair as Repaired: repaired_date_key",
      "Fact Bike Repair as Back in fleet: back_date_key",
      "Fact Maintenance Visit as Visit date: visit_date_key",
      "Fact Rental Monthly as Month: month_key",
      // written last, after Station Status (D-T1): the model's order is by creation
      "Fact Station Availability as Snapshot date: snapshot_date_key",
    ]);
    const outrigger = model.relationships.find((r) => r.id === exampleId("infocube:relationship:outrigger"))!;
    expect([outrigger.from_entity_id, outrigger.to_entity_id, outrigger.label, outrigger.from_role]).toEqual([named("Dim Date").id, named("Dim Customer").id, "opened on", "Account opened"]);
    expect(attr("Dim Customer", "account_opened_date_key")).toMatchObject({ is_foreign_key: true, data_type: "integer" });
  });

  it("shows the bus matrix with five facts and Dim Date, Dim Station and Dim Bike conformed (G11, D-H6, D-H9)", () => {
    const m = busMatrix(index, model.entities, model.concepts, "Example – Bike rental");
    expect(m.facts.map((f) => f.name)).toEqual(["Fact Rental", "Fact Rental Monthly", "Fact Bike Repair", "Fact Maintenance Visit", "Fact Station Availability"]);
    expect(m.dimensions.map((d) => [d.name, d.history, d.facts])).toEqual([
      ["Dim Customer", "SCD 2", 1],
      ["Dim Date", "SCD 0", 5],
      ["Dim Rental Flags", "SCD 0", 1],
      ["Dim Bike", "SCD 1", 2],
      ["Dim Station", "SCD 1", 4],
    ]);
    const dots = (fact: string, dim: string) => (m.cells[named(fact).id]![named(dim).id] ?? []).map((d) => d.title);
    expect(dots("Fact Bike Repair", "Dim Date")).toEqual([
      "Fact Bike Repair uses Dim Date as Reported: reported_date_key",
      "Fact Bike Repair uses Dim Date as Repaired: repaired_date_key",
      "Fact Bike Repair uses Dim Date as Back in fleet: back_date_key",
    ]);
    expect(Object.values(m.cells).flatMap((row) => Object.values(row).flat()).every((d) => d.key)).toBe(true);
  });

  it("measures as the topics say: levels semi-additive across Date, the month's average non-additive and calculated (G4, G7, G8)", () => {
    const measure = (e: string, a: string) => {
      const m = index.measureOf(attr(e, a).id)!;
      return [m.additivity, m.semi_note];
    };
    expect(measure("Fact Station Availability", "bikes_docked")).toEqual(["semi", "Date"]);
    expect(measure("Fact Bike Repair", "days_to_repair")).toEqual(["additive", null]);
    expect(measure("Fact Rental Monthly", "avg_price")).toEqual(["non", null]);
    expect(attr("Fact Rental Monthly", "avg_price")).toMatchObject({ is_calculated: true, calc_rule: "revenue / NULLIF(rentals, 0)" });
    expect(model.attributes.filter((a) => a.entity_id === named("Fact Maintenance Visit").id).some((a) => index.measureOf(a.id))).toBe(false);
    expect(index.cubeOf(named("Fact Maintenance Visit").id)!.is_factless).toBe(true);
  });

  it("turns Dim Date's unknown member on, date_key -1 and date_label «Not yet» (D-G4, D-H3)", () => {
    expect(index.unknownOn(named("Dim Date").id)).toBe(true);
    expect(["date_key", "date_label", "calendar_date"].map((a) => unknownValueOf(index, attr("Dim Date", a)))).toEqual(["-1", "Not yet", ""]);
  });

  it("writes the star before the sign-off, Fact Station Availability after Station Status, every feed approved by Sam (D-T1)", () => {
    const star = new Set(model.entities.filter((e) => e.model_level === "dimensional").map((e) => e.id));
    const targets = new Set(model.attributes.filter((a) => star.has(a.entity_id)).map((a) => a.id));
    for (const m of cube.cube_mapping.filter((r) => targets.has(r.attribute_id))) {
      expect([m.status, m.approved_by], m.id).toEqual(["approved", EXAMPLE_PEOPLE.sam.id]);
      expect(m.approved_at! < EXAMPLE_BASELINE.at && m.approved_at! >= m.created_at, m.id).toBe(true);
    }
    expect(named("Fact Station Availability").created_at > EXAMPLE_MODEL_AT.stationStatus).toBe(true);
    for (const e of model.entities.filter((r) => star.has(r.id))) expect(e.updated_at < EXAMPLE_BASELINE.at, e.name).toBe(true);
  });
});

describe("the example's requirements and baselines for chapters E and I (slice 55)", () => {
  const model = workspaceModelOf(db as unknown as StoredRows, EXAMPLE_IDS.workspace);
  const index = buildRequirementIndex(db.requirement, db.requirement_link, model);
  const req = (key: string) => live(db.requirement).find((r) => r.key === key)!;
  const entity = (name: string) => model.entities.find((e) => e.name === name && e.model_level === "logical")!;
  const attr = (e: string, a: string) => model.attributes.find((x) => x.entity_id === entity(e).id && x.name === a)!;
  const label = (id: string) => {
    const a = model.attributes.find((x) => x.id === id)!;
    return `${model.entities.find((e) => e.id === a.entity_id)!.name}.${a.name}`;
  };

  it("holds every kind, with the statuses, owners, references and expressions E1 reads (D-R1)", () => {
    expect(["BR-4", "BR-5", "BR-6", "BR-7", "BR-8"].map((k) => [k, KIND_NAMES[req(k).kind], STATUS_NAMES[req(k).status], req(k).owner_name, req(k).external_ref, req(k).expression])).toEqual([
      ["BR-4", "Business rule", "Agreed", "Finance", null, "price >= 0"],
      ["BR-5", "Non-functional", "Draft", "IT security", "SEC-12", null],
      ["BR-6", "Business need", "Agreed", "Operations team", "CITY-2026-04", null],
      ["BR-7", "Data requirement", "Agreed", "Operations team", null, null],
      ["BR-8", "Data requirement", "Implemented", "Fleet team", null, null],
    ]);
    // D-S4: the new ones in their kind's template headings, BR-1 to BR-3 one sentence
    expect(req("BR-4").description_html).toMatch(/^<h4>The rule in words<\/h4><p>/);
    expect(req("BR-1").description_html).toBe("<p>Operations want revenue per start station per calendar month, to decide where to add bikes.</p>");
    expect(db.workspace.find((w) => w.id === EXAMPLE_IDS.workspace)!.requirement_key_next).toBe(9);
  });

  it("breaks BR-6 down into BR-7, and BR-6 cannot be put under its own part (E2)", () => {
    expect(index.children(req("BR-6").id).map((r) => r.key)).toEqual(["BR-7"]);
    expect(index.children(req("BR-1").id).map((r) => r.key)).toEqual(["BR-2"]);
    expect(canBeParent(db.requirement, req("BR-6").id, req("BR-7").id)).toBe(false);
  });

  it("covers as the topics say: BR-7 3 of 4 (rainy_days not approved), BR-8 0 of 1 (its column left the source), no roll-up (E2, E4)", () => {
    const line = (key: string) => {
      const c = index.coverage(req(key).id);
      return `${c.covered.length} of ${c.total}`;
    };
    expect(["BR-4", "BR-5", "BR-6", "BR-7", "BR-8"].map(line)).toEqual(["1 of 1", "1 of 1", "1 of 1", "3 of 4", "0 of 1"]);
    const gaps = (key: string) => index.coverage(req(key).id).notApproved.map((id) => `${label(id)} · ${GAP_REASONS[index.gapReason(id) ?? "none"]}`);
    expect(gaps("BR-7")).toEqual(["City Mobility Report.rainy_days · not approved"]);
    expect(gaps("BR-8")).toEqual(["Bike.purchase_date · column left the source"]);
  });

  it("reaches the elements as E3 and E5 say: Rental.price BR-2 and BR-4 via mapping, RENTAL BR-4 only, Rental three", () => {
    const list = (target: Parameters<typeof index.of>[0]) => {
      const { direct, indirect } = index.of(target);
      return [...direct.map((r) => r.key), ...indirect.map((x) => `${x.requirement.key} ${x.via}`)];
    };
    expect(list({ kind: "attribute", id: attr("Rental", "price").id })).toEqual(["BR-2", "BR-4 via mapping"]);
    expect(list({ kind: "source_table", id: model.sourceTables.find((t) => t.name === "RENTAL")!.id })).toEqual(["BR-4 via mapping"]);
    expect(list({ kind: "entity", id: entity("Rental").id })).toEqual(["BR-1", "BR-2 via attribute", "BR-4 via mapping"]);
    expect(list({ kind: "mapping", id: exampleId("mapping:rental.PRICE>rental.price") })).toEqual(["BR-4"]);
  });

  it("lights no dimensional mapping under Focus on BR-2: its scope is logical, so Fact Rental fades (E6, D-S1)", () => {
    const lit = requirementFocusLit(model, index.scope(req("BR-2").id));
    expect(lit.entities.has(entity("Rental").id)).toBe(true);
    expect(lit.entities.has(model.entities.find((e) => e.name === "Fact Rental")!.id)).toBe(false);
    expect(lit.lines?.size ?? 0).toBe(0);
  });

  it("writes every requirement and link before the sign-off, after what it is about; Sam set the Agreed and Implemented ones (D-T1)", () => {
    for (const r of live(db.requirement)) {
      expect(r.updated_at < EXAMPLE_BASELINE.at, r.key).toBe(true);
      if (["BR-4", "BR-6", "BR-7", "BR-8"].includes(r.key)) expect([r.version, r.updated_by], r.key).toEqual([2, EXAMPLE_PEOPLE.sam.id]);
    }
    expect(req("BR-6").created_at > entity("City Mobility Report").created_at).toBe(true);
    for (const k of live(db.requirement_link)) expect(k.created_at < EXAMPLE_BASELINE.at).toBe(true);
  });

  it("takes the hand-over on 9 December at 12:00, after the retirement of PURCHASED (I1, D-R2)", () => {
    const [stage1, handover] = db.baseline;
    expect([stage1!.name, handover!.name, handover!.note, handover!.created_at]).toEqual([EXAMPLE_BASELINE.name, EXAMPLE_HANDOVER.name, "Handed to the build team.", EXAMPLE_HANDOVER.at]);
    expect(handover!.created_at > EXAMPLE_SOURCES_AT.retired).toBe(true);
  });
});

// slice 56 (Help 4b, D-F1, D-F3, D-S3, D-S4, D-S6, D-T1 to D-T3): chapter F's working layer, by the app's own rules
describe("the example's canvas and working layer for chapter F (slice 56)", () => {
  const ws = EXAMPLE_IDS.workspace;
  const m = workspaceModelOf(db as unknown as StoredRows, ws);
  const canvasId = (key: string) => exampleId(`canvas:${key}`);
  const cardsOn = (key: string) => live(db.canvas_item).filter((i) => i.canvas_id === canvasId(key));
  const nameOf = (i: { entity_id: string | null; source_table_id: string | null }) =>
    i.entity_id ? m.entities.find((e) => e.id === i.entity_id)!.name : m.sourceTables.find((t) => t.id === i.source_table_id)!.name;
  const signOff = (at: string) => at < EXAMPLE_BASELINE.at;

  it("frames Topic: Frames as F1 says: Fleet, BOOKING with BIKE from FLEET (the deliberate gap), Later collapsed (D-F3, D-S6)", () => {
    const frames = live(db.frame).filter((f) => f.canvas_id === canvasId("frames"));
    const members = (f: (typeof frames)[number]) => cardsOn("frames").filter((i) => i.frame_id === f.id).sort((a, b) => a.x - b.x).map(nameOf);
    expect(frames.map((f) => [f.name, f.kind, f.collapsed, members(f)])).toEqual([
      ["Fleet", "concept", false, ["Bike Model", "Bike"]],
      ["BOOKING", "source_system", false, ["BIKE", "CUSTOMER", "RENTAL"]],
      ["Later", "free", true, ["Station Status", "STATION_STATUS"]],
    ]);
    // Doesn't belong here: BIKE alone, by the frames' own rule
    const subject = (i: (typeof db.canvas_item)[number]) =>
      i.entity_id ? { entityConceptId: m.entities.find((e) => e.id === i.entity_id)!.concept_id } : { sourceSystemId: m.sourceTables.find((t) => t.id === i.source_table_id)!.source_system_id };
    const misplaced = frames.flatMap((f) => cardsOn("frames").filter((i) => i.frame_id === f.id && isMisplaced(f, subject(i))).map(nameOf));
    expect(misplaced).toEqual(["BIKE"]);
    // Later's lines cross its edge: Station Status's relationship to Station, and STATION_STATUS's two Drafts into Station
    expect(cardsOn("frames").filter((i) => !i.frame_id).map(nameOf)).toEqual(["Station"]);
    expect(frames.every((f) => signOff(f.created_at))).toBe(true);
  });

  it("holds the two notes of F2: Alex's open on Rental's card, Sam's resolved and free, both before the sign-off", () => {
    const notes = live(db.note).filter((n) => n.canvas_id === canvasId("canvasnotes"));
    const pinnedTo = (n: (typeof notes)[number]) => (n.pin_canvas_item_id ? nameOf(db.canvas_item.find((i) => i.id === n.pin_canvas_item_id)!) : null);
    expect(notes.map((n) => [n.body_text, n.status, n.color, pinnedTo(n), n.created_by, n.resolved_by])).toEqual([
      ["Ask Finance: does a cancelled rental still count in revenue?", "open", "yellow", "Rental", alex.id, null],
      ["Station names checked with the operations team.", "resolved", "green", null, EXAMPLE_PEOPLE.sam.id, EXAMPLE_PEOPLE.sam.id],
    ]);
    expect(notes.every((n) => signOff(n.created_at) && signOff(n.updated_at))).toBe(true);
    expect(live(db.note)).toHaveLength(2);
  });

  it("labels as F3 and F4 say: GDPR-3 on two attributes, two columns and two mappings, pinned; BIKE-12 on Bike.purchase_date (D-S4)", () => {
    const labels = live(db.label).map((l) => {
      const links = live(db.label_link).filter((k) => k.label_id === l.id);
      const count = (col: "entity_id" | "attribute_id" | "source_table_id" | "source_column_id" | "mapping_id") => links.filter((k) => k[col]).length;
      return [l.name, count("entity_id"), count("attribute_id"), count("source_table_id"), count("source_column_id"), count("mapping_id")];
    });
    // the label panel's order: entities, attributes, tables, columns, mappings («Marks 2 attributes, 2 columns, 2 mappings.»)
    expect(labels).toEqual([
      ["BIKE-12", 0, 1, 0, 0, 0],
      ["GDPR-3", 0, 2, 0, 2, 2],
    ]);
    expect(db.project_pinned_label.map((p) => [db.project.find((x) => x.id === p.project_id)!.name, db.label.find((l) => l.id === p.label_id)!.name])).toEqual([["Learn: F Canvas", "GDPR-3"]]);
    // GDPR-3 came after Customer.phone (9 December), before the hand-over
    const gdpr = db.label.find((l) => l.name === "GDPR-3")!;
    expect(gdpr.created_at > "2026-12-09T09:00:00.000Z" && gdpr.created_at < EXAMPLE_HANDOVER.at).toBe(true);
  });

  it("follows GDPR-3 on its live canvas: Customer and CUSTOMER as context, their labeled rows only, each in its frame (F4, D-T2)", () => {
    const canvas = db.canvas.find((c) => c.id === canvasId("gdpr3"))!;
    expect([canvas.name, canvas.live_label_id]).toEqual(["GDPR-3", exampleId("label:GDPR-3")]);
    const membership = liveMembership(canvas.live_label_id!, { ...m, links: live(db.label_link) });
    const items = cardsOn("gdpr3");
    expect(items.map((i) => [nameOf(i), i.live_level, i.row_filter]).sort()).toEqual([
      ["CUSTOMER", "context", "labeled"],
      ["Customer", "context", "labeled"],
    ]);
    expect([...membership.entities.values(), ...membership.tables.values()]).toEqual(["context", "context"]);
    const rowName = (id: string) => m.attributes.find((a) => a.id === id)?.name ?? m.sourceColumns.find((c) => c.id === id)!.name;
    expect([...membership.relevantRows].map(rowName).sort()).toEqual(["EMAIL", "PHONE", "email", "phone"]);
    const frames = live(db.frame).filter((f) => f.canvas_id === canvas.id);
    expect(frames.map((f) => [f.name, f.kind, items.filter((i) => i.frame_id === f.id).map(nameOf)]).sort()).toEqual([
      ["BOOKING", "source_system", ["CUSTOMER"]],
      ["Customer", "concept", ["Customer"]],
    ]);
  });

  it("puts Learn: F Canvas between E and G, its nine canvases in the chapter's order, everything but GDPR-3's before the sign-off (D-F4)", () => {
    expect(db.project.map((p) => p.name)).toEqual(["Learn: A Getting started", "Learn: B Sources", "Learn: C The logical model", "Learn: D Mappings", "Learn: E Requirements", "Learn: F Canvas", "Learn: G InfoCube"]);
    const keys = ["frames", "canvasnotes", "labels", "layers", "changes", "names", "notation", "outline"];
    const rows = [...db.canvas.filter((c) => keys.map(canvasId).includes(c.id)), ...db.canvas_item.filter((i) => keys.map(canvasId).includes(i.canvas_id))];
    expect(rows.filter((r) => !signOff(r.created_at) || !signOff(r.updated_at)).map((r) => r.id)).toEqual([]);
  });

  it("shows Topic: Names on a canvas with aliases and Customer's card an exception: Entity aliases between, Attribute aliases ticked (F7, D-S3)", () => {
    const canvas = db.canvas.find((c) => c.id === canvasId("names"))!;
    expect([namesControl(canvas, db.canvas_item, "entity"), namesControl(canvas, db.canvas_item, "attribute")]).toEqual(["mixed", "alias"]);
    expect(cardsOn("names").filter((i) => i.entity_names).map((i) => [nameOf(i), i.entity_names])).toEqual([["Customer", "name"]]);
  });

  it("draws Topic: Page outline on one A4 landscape page at 7 pt (F9)", () => {
    const canvas = db.canvas.find((c) => c.id === canvasId("outline"))!;
    expect(canvas.look.pageOutline).toEqual({ paper: "A4", orientation: "landscape", pt: 7 });
    const boxes = cardsOn("outline").map((i) => ({ x: i.x, y: i.y, w: 256, h: cardHeightFor(m.attributes.filter((a) => a.entity_id === i.entity_id).length) }));
    expect(outlinePages(figureBoxOf(boxes)!, canvas.look.pageOutline!).pages).toHaveLength(1);
  });

  it("lights Rental and RENTAL only under Focus on Rental.start_station_id: Focus follows the mappings, not the relationships (F5)", () => {
    const lit = targetLit(m, { t: "attribute", id: exampleId("attribute:rental.start_station_id") });
    expect([[...lit.entities].map((id) => m.entities.find((e) => e.id === id)!.name), [...lit.tables].map((id) => m.sourceTables.find((t) => t.id === id)!.name)]).toEqual([["Rental"], ["RENTAL"]]);
  });
});

// slice 57 (Help 4c, chapter H; D-V3, D-S2 to D-S4, D-T1, D-T2): the three documents, built by the document page's own
// path (`documentModel` over the example's store, `documentStateFor`, `buildDocument`)
describe("chapter H: the example's three documents", () => {
  const store = exampleStore(STORE_SCHEMA);
  const workspace = db.workspace.find((w) => w.id === EXAMPLE_IDS.workspace)!;
  const docOf = (key: string) => db.document_definition.find((d) => d.id === exampleId(key))!;
  const built = async (key: string) => {
    const doc = docOf(key);
    const model = (await documentModel(store, workspace, doc))!;
    const state = documentStateFor(model.snapshot, { source: model.source, changes: (a) => model.changes[a ?? ""] ?? { kind: "pending" } });
    const tree = buildDocument({ definition: doc, state, types: DOCUMENT_SECTION_TYPES, date: "2026-12-13", time: (iso) => iso });
    return { doc, tree, text: JSON.stringify(tree) };
  };
  const canvasName = (id: string) => db.canvas.find((c) => c.id === id)!.name;
  const figuresOf = (key: string, type = "diagrams") => (docOf(key).sections.find((s) => s.type === type)!.options.figures as { canvasId: string }[]).map((f) => canvasName(f.canvasId));

  it("draws no figure that is gone or a label canvas in any of them (F2: the live canvas GDPR-3 left out of the dictionary)", async () => {
    for (const key of Object.values(EXAMPLE_DOCUMENTS).map((d) => d.key)) {
      const { text } = await built(key);
      expect(text, key).not.toContain("(canvas no longer exists)");
      expect(text, key).not.toContain("label canvases are not drawn");
    }
    expect(figuresOf(EXAMPLE_DOCUMENTS.dictionary.key)).not.toContain("GDPR-3");
    // F13 (Łukasz, after step 2): a section holds at most 50 figures; the dictionary's Diagrams Learn: A's canvases only
    expect(figuresOf(EXAMPLE_DOCUMENTS.dictionary.key)).toEqual(["Overview: logical model"]);
    // D-S9 (b): the dictionary's and the sign-off package's Overview figures in parts at 75 %; the specification's as made
    const sizes = (key: string) => docOf(key).sections.flatMap((s) => ((s.options.figures as { size: string }[] | undefined) ?? []).map((f) => f.size));
    expect([sizes(EXAMPLE_DOCUMENTS.dictionary.key), sizes(EXAMPLE_DOCUMENTS.signoff.key), sizes(EXAMPLE_DOCUMENTS.s2t.key)]).toEqual([["75"], ["75", "75"], ["auto"]]);
    for (const d of db.document_definition) for (const s of d.sections) expect(((s.options.figures as unknown[] | undefined) ?? []).length, `${d.name} ${s.type}`).toBeLessThanOrEqual(50);
  });

  it("makes the specification from the live model: all mappings, the Draft mark, one figure of Topic: Statuses adjusted and turned (D-S2, D-S3)", async () => {
    const { doc, tree, text } = await built(EXAMPLE_DOCUMENTS.s2t.key);
    expect([doc.source_kind, doc.scope.mappings, doc.style.watermark, doc.style.language]).toEqual(["live", "all", true, null]);
    expect(tree.sections.map((s) => s.heading)).toEqual(["Conventions and notation", "Diagrams", "Source-to-target mapping", "Source tables", "Dimensional model", "Data quality rules"]);
    expect(tree.frame.watermark).toBe("DRAFT · live model");
    expect(docOf(EXAMPLE_DOCUMENTS.s2t.key).sections.find((s) => s.type === "diagrams")!.options.figures).toEqual([
      expect.objectContaining({ canvasId: exampleId("canvas:statuses"), view: "custom", rows: "all", lines: { rel: true, map: true, src: false, cube: false }, status: true, orientation: "landscape" }),
    ]);
    // the two Drafts into Station.geo_point are in, marked Draft
    const s2t = JSON.stringify(tree.sections.find((s) => s.type === "s2t")!.nodes);
    expect(s2t).toContain("LAT");
    expect(s2t).toContain("LON");
    expect(s2t).toContain("Draft");
    expect(text).not.toContain("WERSJA ROBOCZA");
  });

  it("makes the sign-off package from the hand-over, in Polish, Learn: A's canvases only, its changes since Stage 1 sign-off the nine (D-V2, D-S4)", async () => {
    const { doc, tree } = await built(EXAMPLE_DOCUMENTS.signoff.key);
    expect([doc.source_kind, doc.baseline_id, doc.style.language, doc.style.watermark, doc.scope.mappings]).toEqual(["baseline", exampleId(EXAMPLE_HANDOVER.key), "pl", false, "all"]);
    expect(figuresOf(EXAMPLE_DOCUMENTS.signoff.key, "diagrams")).toEqual(["Overview: logical model"]);
    expect(tree.contents.heading).toBe("Spis treści");
    expect(tree.cover.rows.find((r) => r.key === "state")!.value).toBe(`Baseline „${EXAMPLE_HANDOVER.name}” z dnia ${EXAMPLE_HANDOVER.at}`);
    expect(tree.sections.map((s) => s.heading)).toContain("Słownik danych");
    const changes = tree.sections.find((s) => s.type === "changes")!;
    expect(changes.heading).toBe(`Zmiany od “${EXAMPLE_BASELINE.name}”`);
    const groups = JSON.stringify(changes.nodes);
    expect(groups).toContain("Dodane (3)");
    expect(groups).toContain("Zmienione (6)");
    expect(groups).not.toContain("Usunięte");
    expect(tree.frame.watermark).toBe("");
  });
});

// slice 58 (Help 5a, D-S1 to D-S5, D-T1, D-T7): chapter J's catalog, as the drawer and the search answer a reader of the
// example. The server's own reads (`catalogSearchView`, `catalogItemView`) over the example; the adapter behind the router
// is a scratch file, so nothing else is read.
describe("the example's catalog for chapter J (slice 58)", () => {
  const READER = "01a0f9e9-2000-7588-bf2c-d0927cb58233";
  const ORG = EXAMPLE_IDS.organization;
  const WS = EXAMPLE_IDS.workspace;
  let before: string | undefined;
  beforeAll(() => {
    before = process.env.INFOMAPPER_DEV_DB;
    process.env.INFOMAPPER_DEV_DB = path.join(mkdtempSync(path.join(tmpdir(), "example-j-")), "db.json");
  });
  afterAll(() => {
    if (before === undefined) delete process.env.INFOMAPPER_DEV_DB;
    else process.env.INFOMAPPER_DEV_DB = before;
  });
  const catalog = async () => {
    const c = await import("@/compose/catalog");
    const { exampleCatalogReadable } = await import("@/data/example/store");
    const { stateOf } = await import("@/modules/infocatalog/domain/address");
    const readable = await exampleCatalogReadable(READER, STORE_SCHEMA);
    return {
      search: async (params: Record<string, string>) => (await c.catalogSearchView(READER, new Set(), readable, stateOf(params, ORG)))!,
      item: async (kind: string, key: string) => (await c.catalogItemView(READER, new Set(), readable, ORG, `${kind}:${WS}:${exampleId(key)}`))!,
    };
  };
  const checks = (x: { completeness: { met: number; total: number; checks: readonly { label: string; met: boolean }[] } | null }) =>
    x.completeness && [`${x.completeness.met}/${x.completeness.total}`, x.completeness.checks.filter((k) => !k.met).map((k) => k.label)];

  it("holds the five entries, by Alex before the sign-off, every example made up; no catalog editor (D-S2, D-S3)", () => {
    const what = (e: (typeof db.catalog_entry)[number]) =>
      e.entity_id ? db.entity.find((x) => x.id === e.entity_id)!.name : e.source_system_id ? db.source_system.find((x) => x.id === e.source_system_id)!.name : `Customer.${db.attribute.find((x) => x.id === e.attribute_id)!.name}`;
    expect(live(db.catalog_entry).map((e) => [what(e), e.owner_text, e.steward_text, e.description?.slice(0, 20) ?? null, e.examples.length, e.tags])).toEqual([
      ["Customer", "Operations team", "Sam Reviewer", "Someone with an acco", 2, ["customer", "personal-data"]],
      ["Rental", "Operations team", "Sam Reviewer", "One ride: it starts ", 2, ["rental"]],
      ["Station", "Operations team", "Sam Reviewer", "A docking station wh", 2, ["station"]],
      ["FLEET", "Fleet maintenance team", "Alex Modeller", null, 0, []],
      ["Customer.email", null, null, "The address the ride", 0, ["personal-data"]],
    ]);
    for (const e of db.catalog_entry) expect([e.created_by, e.created_at < EXAMPLE_BASELINE.at, e.examples.every((x) => x.made_up)]).toEqual([alex.id, true, true]);
    expect(db.catalog_editor).toEqual([]);
  });

  it("keeps slice 51's concept definitions (D-S1), shown as the concept's Definition", async () => {
    const concept = await (await catalog()).item("concept", "concept:cust");
    expect(concept.details.texts).toEqual([{ title: "Definition", text: "People who hold an account and rent bikes: their account, contact data and who referred them." }]);
    expect([concept.responsibility, concept.completeness]).toEqual([null, null]);
  });

  it("gives FLEET its owner and steward, which BIKE and its columns inherit (J5)", async () => {
    const { item } = await catalog();
    const fleet = await item("source_system", "system:FLEET");
    expect([fleet.responsibility!.owner.text, fleet.responsibility!.owner.from, fleet.responsibility!.steward.text, fleet.responsibility!.steward.from]).toEqual(["Fleet maintenance team", "here", "Alex Modeller", "here"]);
    for (const [kind, key] of [["source_table", "table:bike"], ["source_column", "column:bike.SERIAL_NO"]] as const) {
      const x = await item(kind, key);
      const r = x.responsibility!;
      expect([r.owner.text, r.owner.from, r.steward.text, r.steward.from], key).toEqual(["Fleet maintenance team", "parent", "Alex Modeller", "parent"]);
    }
    const bike = await item("source_table", "table:bike");
    expect(bike.responsibility!.owner.source?.name).toBe("FLEET");
    expect(checks(bike)).toEqual(["3/4", ["Description"]]);
  });

  it("shows Customer.email's own entry, its people inherited from Customer, complete without it (J1, J6, F4)", async () => {
    const { item } = await catalog();
    const email = await item("attribute", "attribute:customer.email");
    expect(email.catalog).toMatchObject({ kind: "entry", writable: false, personalData: true, entry: { description: "The address the rider signed up with; also where receipts go.", examples: [], tags: ["personal-data"] } });
    expect([email.responsibility!.owner.text, email.responsibility!.owner.from, email.responsibility!.steward.text]).toEqual(["Operations team", "parent", "Sam Reviewer"]);
    expect(checks(email)).toEqual(["5/5", []]);
    expect(email.completeness!.checks.map((k) => k.label)).toContain("Personal data covered by a rule");
  });

  it("measures Bike and Customer as J6 says: 2 of 4 without owner and steward, 4 of 4; seven entities missing two or more", async () => {
    const { item, search } = await catalog();
    expect(checks(await item("entity", "entity:bike"))).toEqual(["2/4", ["Owner", "Data steward"]]);
    expect(checks(await item("entity", "entity:customer"))).toEqual(["4/4", []]);
    const missing = await search({ kind: "entities", f: "comp:missing2" });
    expect(missing.rows.map((r) => r.name)).toEqual(["Bike", "Bike Model", "Bike Repair", "City Mobility Report", "Maintenance Visit", "Station Status", "Weather"]);
  });

  it("searches as J2 says: «email» five items in four kinds; the classification keeps the column; Has requirement three (D-S4)", async () => {
    const { search } = await catalog();
    const email = await search({ q: "email" });
    expect(email.rows.map((r) => `${r.kind} ${r.name}`)).toEqual([
      "attribute email",
      "source_column EMAIL",
      "requirement BR-3 Customer email has a valid format",
      "requirement BR-5 Personal data masked outside production",
      "mapping CUSTOMER.EMAIL → Customer.email",
    ]);
    expect((await search({ q: "email", f: "class:PII" })).rows.map((r) => `${r.kind} ${r.name}`)).toEqual(["source_column EMAIL"]);
    const has = await search({ q: "email", c: "has.requirement" });
    expect([has.rows.map((r) => r.kind), has.query]).toEqual([["attribute", "source_column", "mapping"], 'text ~ "email" AND has requirement']);
    expect((await search({ kind: "columns", c: "no.mapping" })).rows.map((r) => r.name)).toEqual(["WIND_DIR", "CAPACITY", "CREATED_BY"]);
    expect((await search({ q: "receipts" })).rows.map((r) => `${r.kind} ${r.name}`)).toEqual(["attribute email"]);
  });

  it("follows RENTAL.PRICE's lineage as J3 says", async () => {
    const price = await (await catalog()).item("source_column", "column:rental.PRICE");
    const layer = (side: "lineage" | "impact", key: string) => price[side]!.layers.find((l) => l.key === key)?.chips.map((c) => c.label);
    expect(layer("lineage", "attributes")).toEqual(["Rental.price", "City Mobility Report.revenue"]);
    expect(layer("lineage", "dimensional")).toEqual(["Fact Rental.price", "Fact Rental.price_per_km", "Fact Rental Monthly.revenue", "Fact Rental Monthly.avg_price"]);
    expect(layer("lineage", "requirements")?.map((r) => r.split(" ")[0])).toEqual(["BR-2", "BR-7", "BR-4"]);
    expect(layer("impact", "requirements")?.map((r) => r.split(" ")[0])).toEqual(["BR-1", "BR-6", "BR-2", "BR-7", "BR-4"]);
  });
});
