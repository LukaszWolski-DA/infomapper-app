// The help's example "Example – Bike rental" (slice 48, step 2a; AC-5, H5.4, H5.10): the committed file is what the
// seed builds now, and the seed holds what the PRD and Łukasz's answers ask (8 December 2026).

import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { exampleGaps } from "@/compose/example-gaps";
import { buildExample, buildExampleDb, EXAMPLE_BASELINES_FILE, EXAMPLE_DB_FILE, exampleBaselinesText, exampleDbText } from "@/compose/example-seed";
import { baselineContentOfRows } from "@/compose/baselines";
import { compareBaselines } from "@/domain/baseline/compare";
import { baselineSummary } from "@/domain/baseline/content";
import { EXAMPLE_BASELINE, EXAMPLE_CHANGED_AT, EXAMPLE_HANDOVER, EXAMPLE_IDS, EXAMPLE_PEOPLE, exampleId } from "@/data/example/ids";
import { EXAMPLE_TWO_ROW_CANVASES } from "@/data/example/seed";
import { lastContentEditor } from "@/domain/model/mapping-rules";

const { db, baselines } = buildExample();
const live = <R extends { deleted_at: string | null }>(rows: readonly R[]) => rows.filter((r) => r.deleted_at === null);
const { alex, sam } = EXAMPLE_PEOPLE;

describe("the example's seed", () => {
  it("is the committed file (run npm run example:build after changing the seed)", () => {
    const committed = readFileSync(path.resolve(EXAMPLE_DB_FILE), "utf8").replace(/\r\n/g, "\n");
    expect(committed).toBe(exampleDbText(db));
    const contents = readFileSync(path.resolve(EXAMPLE_BASELINES_FILE), "utf8").replace(/\r\n/g, "\n");
    expect(contents).toBe(exampleBaselinesText(baselines));
  });

  it("builds the same rows every time (fixed ids and times)", () => {
    expect(exampleDbText(buildExampleDb())).toBe(exampleDbText(db));
  });

  it("has unique ids in UUID v7's layout", () => {
    const ids = Object.values(db).flatMap((rows) => (Array.isArray(rows) ? rows.flatMap((r: { id?: string }) => (r.id ? [r.id] : [])) : []));
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it("is one workspace of its own organization: four-eyes on, InfoCube, InfoDocumenter and InfoCatalog on with their licences, Data Vault 2.0 mode on", () => {
    expect(db.organization.map((o) => [o.id, o.name])).toEqual([[EXAMPLE_IDS.organization, "Example"]]);
    expect(db.workspace).toHaveLength(1);
    const [w] = db.workspace;
    expect(w).toMatchObject({ id: EXAMPLE_IDS.workspace, name: "Example – Bike rental", four_eyes: true, infocube: true, infodoc: true, dv2_mode: true, catalog_shown: true, archived_at: null, doc_language: "en" });
    expect(db.organization_licence.map((l) => l.module)).toEqual(["infocube", "infodoc", "infocatalog"]);
  });

  // fix/help-1-content, decision (a) 4 and B2; slice 58 (D-S3): FLEET's and Customer.email's
  it("holds catalog entries for Customer, Rental and Station (owner Operations team, steward Sam Reviewer, two examples each), FLEET and Customer.email", () => {
    const named = db.catalog_entry.map((e) => [
      db.entity.find((x) => x.id === e.entity_id)?.name ?? db.source_system.find((x) => x.id === e.source_system_id)?.name ?? db.attribute.find((x) => x.id === e.attribute_id)?.name,
      e.owner_text,
      e.steward_text,
      e.examples.length,
      e.tags,
      e.created_by,
    ]);
    expect(named).toEqual([
      ["Customer", "Operations team", "Sam Reviewer", 2, ["customer", "personal-data"], alex.id],
      ["Rental", "Operations team", "Sam Reviewer", 2, ["rental"], alex.id],
      ["Station", "Operations team", "Sam Reviewer", 2, ["station"], alex.id],
      ["FLEET", "Fleet maintenance team", "Alex Modeller", 0, [], alex.id],
      ["email", null, null, 0, ["personal-data"], alex.id],
    ]);
    for (const e of db.catalog_entry) expect(e.examples.every((x) => x.made_up)).toBe(true);
  });

  // fix/help-1-content, decision (a) 1 and B5
  it("flags the business keys whose source columns are classified Business key", () => {
    const names = db.attribute.filter((a) => a.is_business_key).map((a) => `${db.entity.find((e) => e.id === a.entity_id)!.name}.${a.name}`);
    expect(names.sort()).toEqual(["Bike Model.model_code", "Bike.serial_number", "Customer.customer_number", "Rental.rental_number", "Station.station_code"]);
  });

  // slice 63 (AC-8): the preset «Data warehouse», which matches the conventions' text; every name follows it (the gaps
  // test finds no naming line), and no BK line: every column classified BK feeds a business key or a copy (D-S1 a)
  it("has the naming preset Data warehouse, written at the sign-off", () => {
    expect(db.naming_rule.filter((r) => r.deleted_at === null).map((r) => [r.kind, r.style, r.pk_suffix, r.bk_suffixes])).toEqual([
      ["concept", "title", null, null],
      ["entity", "title", null, null],
      ["attribute", "snake", "_id", "_number, _code"],
      ["relationship", "lower", null, null],
      ["fact", "title", null, null],
      ["dimension", "title", null, null],
    ]);
    expect(Object.values(baselines).every((c) => c.model.namingRules.length === 6)).toBe(true);
  });

  // fix/help-1-content, decision (a) 2 and B1
  it("holds the baseline Stage 1 sign-off, taken before Alex's two changes and the two re-imports of 9 December (slice 50, D-B3), and the hand-over after them (slice 55)", () => {
    expect(db.baseline.map((b) => [b.name, b.created_by, b.created_at, b.note])).toEqual([
      [EXAMPLE_BASELINE.name, alex.id, EXAMPLE_BASELINE.at, EXAMPLE_BASELINE.note],
      // slice 55 (Help 4a, D-R2, D-T3): Hand-over to developers, 9 December 12:00, after everything of that day
      [EXAMPLE_HANDOVER.name, alex.id, EXAMPLE_HANDOVER.at, EXAMPLE_HANDOVER.note],
    ]);
    const content = baselines[db.baseline[0]!.id]!;
    expect(db.baseline[0]).toMatchObject(baselineSummary(content));
    const changes = compareBaselines(content, baselineContentOfRows(db, EXAMPLE_IDS.workspace)!);
    // slice 50 (D-B3): only what came after the sign-off; the notes, the comments and the new systems came before it
    expect(changes.map((c) => [c.kind, c.change, c.label, c.fields.map((f) => f.field).join(" ")])).toEqual([
      ["attribute", "added", "Customer.phone", ""],
      ["mapping", "added", "CUSTOMER.PHONE → Customer.phone", ""],
      ["mapping", "changed", "BIKE.SERIAL_NO → Bike.serial_number", "status"],
      // Łukasz's decision of 10 December 2026: the live mapping reads CODE's three columns too; the baseline's read STATUS_CD alone
      ["mapping", "changed", "RENTAL.STATUS_CD, CODE.CATEGORY, CODE.CODE, CODE.LABEL → Rental.status", "status source_columns rule"],
      ["source_column", "added", "BOOKING · STATION.CAPACITY", ""],
      ["source_column", "changed", "BOOKING · CUSTOMER.CREATED_BY", "missing"],
      ["source_column", "changed", "BOOKING · STATION.STATION_NM", "name"],
      ["source_column", "changed", "FLEET · BIKE.PURCHASED", "missing"],
      ["source_column", "changed", "FLEET · BIKE.SERIAL_NO", "type"],
    ]);
    // slice 55 (D-R2): Stage 1 compared with the hand-over shows the same nine; the hand-over with Now none; the rows' counts
    const handover = baselines[db.baseline[1]!.id]!;
    expect(db.baseline[1]).toMatchObject(baselineSummary(handover));
    const key = (c: { kind: string; change: string; label: string }) => `${c.kind} ${c.change} ${c.label}`;
    expect(compareBaselines(content, handover).map(key)).toEqual(changes.map(key));
    expect(compareBaselines(handover, baselineContentOfRows(db, EXAMPLE_IDS.workspace)!)).toEqual([]);
    expect(db.baseline.map((b) => [b.entity_count, b.mapping_count, b.requirement_count])).toEqual([
      [10, 59, 8],
      [10, 60, 8],
    ]);
    const status = db.mapping.find((m) => m.id === exampleId("mapping:rental.STATUS_CD>rental.status"))!;
    expect(status).toMatchObject({ status: "review", approved_by: null, updated_by: alex.id, updated_at: EXAMPLE_CHANGED_AT, version: 3 });
    expect(content.model.mappings.find((m) => m.id === status.id)).toMatchObject({ status: "approved", approved_by: sam.id, rule_expression: "The LABEL from CODE where CODE = STATUS_CD" });
    expect(db.attribute.find((a) => a.id === exampleId("attribute:customer.phone"))).toMatchObject({ created_at: EXAMPLE_CHANGED_AT, created_by: alex.id });
  });

  // fix/help-1-content, decision (a) 3
  // slice 57 (Help 4c, D-V3, D-T1): the specification from the live model and the sign-off package from the hand-over,
  // both after the hand-over (12:00 UTC)
  it("holds three shared documents by Alex: the dictionary on Stage 1 sign-off, the specification on the live model, the sign-off package on the hand-over", () => {
    expect(db.document_definition.map((d) => [d.name, d.author_id, d.shared, d.preset, d.source_kind, d.baseline_id, d.created_at])).toEqual([
      ["Data dictionary for the business", alex.id, true, "dictionary", "baseline", db.baseline[0]!.id, EXAMPLE_BASELINE.documentAt],
      ["Sign-off package for the client", alex.id, true, "signoff", "baseline", db.baseline[1]!.id, "2026-12-09T12:10:00.000Z"],
      ["Source-to-target specification for ETL", alex.id, true, "s2t", "live", null, "2026-12-09T12:30:00.000Z"],
    ]);
    for (const d of db.document_definition.slice(1)) expect(d.created_at > EXAMPLE_HANDOVER.at).toBe(true);
  });

  it("has the two made-up people on example.com: Alex Modeller a Modeler, Sam Reviewer a Reviewer; no viewer", () => {
    expect(db.app_user.map((u) => [u.display_name, u.email])).toEqual([
      ["Alex Modeller", "alex.modeller@example.com"],
      ["Sam Reviewer", "sam.reviewer@example.com"],
    ]);
    expect(db.workspace_member.map((m) => [m.user_id, m.role])).toEqual([
      [alex.id, "modeler"],
      [sam.id, "reviewer"],
    ]);
  });

  it("holds the core model: 4 systems, 10 tables, 10 logical entities (slice 51: Weather and City Mobility Report; slice 53: REPAIR, VISIT, Station Status, Bike Repair, Maintenance Visit), the star of 10 (slice 53: five facts, five dimensions), 8 requirements (slice 55: BR-4 to BR-8), 2 source keys", () => {
    const entities = live(db.entity);
    expect(live(db.source_system).map((s) => s.name)).toEqual(["BOOKING", "FLEET", "WEATHER", "DOCK_FEED"]);
    expect(live(db.source_table).map((t) => t.name)).toEqual(["CUSTOMER", "STATION", "RENTAL", "CODE", "BIKE", "BIKE_MODEL", "REPAIR", "VISIT", "DAILY_WEATHER", "STATION_STATUS"]);
    expect(entities.filter((e) => e.model_level === "logical").map((e) => e.name)).toEqual(["Customer", "Station", "Bike Model", "Bike", "Rental", "Weather", "City Mobility Report", "Station Status", "Bike Repair", "Maintenance Visit"]);
    expect(entities.filter((e) => e.model_level === "dimensional").map((e) => e.name)).toEqual([
      "Fact Rental", "Dim Customer", "Dim Bike", "Dim Station", "Dim Date",
      "Fact Station Availability", "Fact Bike Repair", "Fact Maintenance Visit", "Fact Rental Monthly", "Dim Rental Flags",
    ]);
    expect(live(db.concept).map((c) => c.name)).toEqual(["Customer", "Rental", "Fleet", "Stations"]);
    expect(live(db.requirement).map((r) => `${r.key} ${r.kind}`)).toEqual(["BR-1 need", "BR-2 data", "BR-3 dq_rule", "BR-4 business_rule", "BR-5 non_functional", "BR-6 need", "BR-7 data", "BR-8 data"]);
    expect(live(db.source_relationship).map((r) => r.name)).toEqual(["FK_RENTAL_CUSTOMER", "FK_RENTAL_START_STATION"]);
    expect(db.cube_entity.map((c) => [c.role, c.fact_type ?? c.history])).toEqual([
      ["fact", "transaction"],
      ["dimension", "history"],
      ["dimension", "overwrite"],
      ["dimension", "overwrite"],
      ["dimension", "keep"],
      ["fact", "periodic"],
      ["fact", "accumulating"],
      ["fact", "transaction"],
      ["fact", "transaction"],
      ["dimension", "keep"],
    ]);
  });

  it("has the seven Learn projects with their canvases in tab order", () => {
    const canvasName = new Map(db.canvas.map((c) => [c.id, c.name]));
    const projects = db.project.map((p) => [p.name, db.project_canvas.filter((l) => l.project_id === p.id).sort((a, b) => a.sort_order - b.sort_order).map((l) => canvasName.get(l.canvas_id))]);
    expect(projects).toEqual([
      ["Learn: A Getting started", ["Overview: logical model"]],
      ["Learn: B Sources", ["Topic: Source systems", "Topic: Re-import", "Topic: Column states", "Topic: Source relationships", "Topic: Classifications", "Topic: Notes", "Topic: Data Vault reading"]],
      // slice 51 (D-C8): chapter C's order, Help 1's Keys and Calculated slotted in
      [
        "Learn: C The logical model",
        ["Topic: Concepts", "Topic: Entities and stereotypes", "Topic: Attributes", "Topic: Keys and copies", "Topic: Copy and paste", "Topic: Calculated attribute", "Topic: Aliases", "Topic: Relationships", "Topic: Roles", "Topic: Self relationship", "Topic: Context entity", "Topic: Informative entity"],
      ],
      // slice 52 (D-E6): chapter D's order, Help 1's three slotted in
      [
        "Learn: D Mappings",
        ["Topic: Direct copy", "Topic: Transformation", "Topic: Combined mapping", "Topic: Several inputs", "Topic: Statuses", "Topic: Type check", "Topic: Sent back to review", "Topic: Mapping notes"],
      ],
      // slice 55 (D-R4): chapter E's six, in the chapter's order
      ["Learn: E Requirements", ["Topic: Requirement kinds", "Topic: Breaking a need down", "Topic: Linking", "Topic: Coverage", "Topic: Requirement cards", "Topic: Focus on a requirement"]],
      // slice 56 (D-F4): chapter F's nine, in the chapter's order; GDPR-3 is the label's live canvas (F4)
      [
        "Learn: F Canvas",
        ["Topic: Frames", "Topic: Canvas notes", "Topic: Labels", "GDPR-3", "Topic: Focus and the layers", "Topic: Changes view", "Topic: Names on a canvas", "Topic: Notation", "Topic: Page outline"],
      ],
      // slice 53 (D-G1): chapter G's order, Help 1's five slotted in
      [
        "Learn: G InfoCube",
        [
          "Topic: Create a dimension", "Topic: Dimensional mappings", "Topic: Lookups", "Topic: Fact and grain", "Topic: Measures", "Topic: Calculated measure", "Topic: History (SCD)",
          "Topic: Role-playing dimensions", "Topic: Unknown member", "Topic: Outriggers", "Topic: Junk dimension", "Topic: Periodic snapshot", "Topic: Accumulating snapshot", "Topic: Factless fact", "Topic: Aggregate fact",
        ],
      ],
    ]);
    // every canvas in exactly one project, every card's canvas a canvas of the example
    expect(new Set(db.project_canvas.map((l) => l.canvas_id)).size).toBe(db.canvas.length);
    expect(db.canvas_item.every((i) => canvasName.has(i.canvas_id))).toBe(true);
  });

  // slice 52 (D-E5, Łukasz, 11 December 2026): one row, unless a line would pass through a card; then two rows
  it("lays every canvas out in one row (H3.1), but in two rows where a line would pass through a card, and Topic: Source systems", () => {
    expect(Object.keys(EXAMPLE_TWO_ROW_CANVASES)).toEqual(["sources", "informative", "overview", "relationships", "concepts", "transform", "fact", "unknown", "lookups", "periodic", "accumulating", "factless", "aggregate", "reqkinds", "linking", "reqfocus", "layers"]);
    const rows = Object.fromEntries(
      (
        [
          ["sources", [4, 4]],
          ["informative", [3, 2]],
          // slice 55: requirement cards count too (a trace is a line): BR-3 under Customer
          ["overview", [4, 2]],
          ["relationships", [3, 1]],
          ["concepts", [4, 1]],
          ["transform", [2, 1]],
          ["fact", [3, 1]],
          ["unknown", [3, 1]],
          // slice 53 (D-T3)
          ["lookups", [2, 1]],
          ["periodic", [3, 1]],
          ["accumulating", [3, 1]],
          ["factless", [3, 1]],
          ["aggregate", [3, 1]],
          // slice 55 (D-T4): the five requirement cards under Rental and Customer; BR-4 under RENTAL; BR-2 under Rental
          ["reqkinds", [2, 5]],
          ["linking", [3, 1]],
          ["reqfocus", [3, 1]],
          // slice 56 (D-T4): Customer under Rental, Bike under Station
          ["layers", [3, 2]],
        ] as const
      ).map(([k, r]) => [EXAMPLE_IDS.canvas(k), r]),
    ) as Record<string, readonly number[]>;
    for (const c of db.canvas) {
      const items = db.canvas_item.filter((i) => i.canvas_id === c.id);
      const ys = [...new Set(items.map((i) => i.y))].sort((a, b) => a - b);
      if (!rows[c.id]) expect(ys.length, c.name).toBe(1);
      else expect(ys.map((y) => items.filter((i) => i.y === y).length), c.name).toEqual(rows[c.id]);
    }
  });

  it("has every approved mapping written by Alex and approved by Sam, never its author (four-eyes, H5.10)", () => {
    const approved = [...live(db.mapping), ...live(db.cube_mapping)].filter((m) => m.status === "approved");
    expect(approved.length).toBeGreaterThan(0);
    for (const m of approved) {
      expect(m.created_by).toBe(alex.id);
      expect(m.approved_by).toBe(sam.id);
      expect(lastContentEditor(m, db.change_event)).toBe(alex.id);
    }
    for (const m of [...live(db.mapping), ...live(db.cube_mapping)].filter((x) => x.status !== "approved")) expect(m.approved_by).toBeNull();
  });

  it("uses made-up data only: every person on example.com, nothing of the demo's organizations", () => {
    const text = JSON.stringify(db);
    expect(db.app_user.every((u) => u.email.endsWith("@example.com"))).toBe(true);
    for (const word of ["Retail", "InfoMate", "Kanton"]) expect(text).not.toContain(word);
  });

  it("has the approved fixes: HOME_DISTRICT fed through to Dim Customer, CREATED_BY Not needed (and WIND_DIR, slice 50; REFERRED_BY mapped since slice 51), a rental's times datetime (G5, G7, G8)", () => {
    const col = (table: string, name: string) => db.source_column.find((c) => c.name === name && db.source_table.find((t) => t.id === c.source_table_id)?.name === table)!;
    const attr = (entity: string, name: string) => db.attribute.find((a) => a.name === name && db.entity.find((e) => e.id === a.entity_id)?.name === entity)!;
    expect(col("CUSTOMER", "HOME_DISTRICT")).toMatchObject({ data_type: "nvarchar", type_length: 40 });
    expect(db.mapping.find((m) => m.attribute_id === attr("Customer", "home_district").id)).toMatchObject({ kind: "direct", status: "approved" });
    expect(db.cube_mapping.find((m) => m.attribute_id === attr("Dim Customer", "home_district").id)).toMatchObject({ kind: "direct", status: "approved" });
    expect(db.source_column.filter((c) => c.not_needed).map((c) => c.name)).toEqual(["CREATED_BY", "WIND_DIR"]);
    expect([attr("Rental", "start_time").data_type, attr("Rental", "end_time").data_type]).toEqual(["datetime", "datetime"]);
  });

  it("has exactly the deliberate gaps, each named on its topic's page (G1, G2, G3, G6; Łukasz, 8 December 2026; CODE's columns read since 10 December; slice 50's D-B1, D-B2; slice 51's C3 and C10; slice 52's D-E2)", () => {
    const serial = "Mappings back in review after a source change: BIKE.SERIAL_NO → Bike.serial_number (business key column changed type, varchar(16) → varchar(20))";
    const purchase = "Attributes without an active source: Bike.purchase_date (historical source only)";
    const draft = (c: string) => `Type conflicts: STATION_STATUS.${c} → Station.geo_point (Draft: numeric(9,6) into geography)`;
    expect(exampleGaps(db, baselines)).toEqual({
      // G1: Unknown member; "Show on canvas and model checks"; slice 50 (D-B1): FLEET's re-import sent Bike.serial_number's mapping back
      // slice 53 (D-G4): Dim Date has its unknown member; (D-H2) Dim Rental Flags.status and Fact Rental.rental_flags_key read
      // Rental.status, back in review since Alex's rule of 9 December (Junk dimension)
      checks: [
        "Approved feeds over logical attributes not yet covered: Bike.serial_number → Dim Bike.serial_number — serial_number has no approved source mapping",
        "Approved feeds over logical attributes not yet covered: Rental.status → Dim Rental Flags.status — status has no approved source mapping",
        "Approved feeds over logical attributes not yet covered: Rental.status + Rental.start_station_id + Rental.end_station_id + Rental.duration_min → Fact Rental.rental_flags_key — status has no approved source mapping",
      ],
      // slice 50 (D-B1, D-B2): in every project that shows Bike
      // slice 52 (D-E2): Alex's two Drafts in every project that shows Station or STATION_STATUS (The type check); Learn: D
      // shows Bike since Topic: Sent back to review
      consistency: ["Learn: A Getting started", "Learn: B Sources", "Learn: C The logical model", "Learn: D Mappings", "Learn: E Requirements", "Learn: F Canvas", "Learn: G InfoCube"].flatMap((p) =>
        // slice 53: Learn: G shows Station since Topic: Create a dimension, so the Drafts' lines too; slice 55: Learn: E
        // shows Bike (Topic: Coverage) but neither Station nor STATION_STATUS, so no Draft's line; slice 56: Learn: F shows
        // Bike and Station (Topic: Frames, and others)
        p === "Learn: E Requirements" ? [`${p}: ${purchase}`, `${p}: ${serial}`] : [`${p}: ${purchase}`, ...["LAT", "LON"].map((c) => `${p}: ${draft(c)}`), `${p}: ${serial}`],
      ),
      // slice 55 (D-R1): BR-7's rainy_days In review (Breaking a need down, Coverage and its reasons); BR-8's
      // purchase_date, whose column left the source (Coverage and its reasons)
      requirements: ["BR-7: City Mobility Report.rainy_days mapped, not approved", "BR-8: Bike.purchase_date mapped, not approved"],
      // G2: Four-eyes approval; G3: Transformation; slice 50: Re-import and changes to resolve
      // slice 51: City Mobility Report.rainy_days, whose join the booking team must confirm (An Informative entity)
      notApproved: [
        "BIKE.SERIAL_NO → Bike.serial_number: review",
        "RENTAL.STATUS_CD + CODE.CATEGORY + CODE.CODE + CODE.LABEL → Rental.status: review",
        "DAILY_WEATHER.OBS_DATE + DAILY_WEATHER.DISTRICT + DAILY_WEATHER.PRECIP_MM + STATION.DISTRICT → City Mobility Report.rainy_days: review",
        // slice 52: Alex's first try at Station.geo_point (Statuses, The type check, A combined mapping)
        "STATION_STATUS.LAT → Station.geo_point: draft",
        "STATION_STATUS.LON → Station.geo_point: draft",
        "CUSTOMER.PHONE → Customer.phone: review",
      ],
      // G6: InfoCube (the surrogate keys and Dim Date's calendar, made by the warehouse); Station.geo_point fed by two Drafts since slice 52
      // slice 53: Dim Date's date_label (D-H3) and Dim Rental Flags' key, made by the warehouse as well
      notFed: ["Dim Bike.bike_key", "Dim Customer.customer_key", "Dim Date.calendar_date", "Dim Date.date_key", "Dim Date.date_label", "Dim Date.month", "Dim Date.year", "Dim Rental Flags.rental_flags_key", "Dim Station.station_key"],
      // G7's CODE columns are read since fix/help-1-content (Łukasz, 10 December 2026: the status rule's inputs)
      // slice 50: the new column STATION.CAPACITY to decide (B3); since slice 51 Weather reads DAILY_WEATHER and City
      // Mobility Report STATION_STATUS's station, time and bikes docked; the rest of DOCK_FEED is not mapped yet (B6, B8)
      // slice 52: LAT and LON read by Alex's two Drafts; slice 53: DOCKS_FREE read by Station Status
      unreadColumns: ["STATION.CAPACITY"],
      coverage: ["BR-1: 1 of 1", "BR-2: 3 of 3", "BR-3: 1 of 1", "BR-4: 1 of 1", "BR-5: 1 of 1", "BR-6: 1 of 1", "BR-7: 3 of 4", "BR-8: 0 of 1"],
      // slice 56 (D-F3): BIKE from FLEET in BOOKING's frame (Frames); Alex's question on Rental, still open (Notes)
      canvas: ["Topic: Frames: BIKE in the frame BOOKING", "Topic: Canvas notes: open note «Ask Finance: does a cancelled rental still count in revenue?»"],
      // slice 57 (Help 4c, D-S9 (b)): the specification's Topic: Statuses under the document's 6 pt, the one deliberate gap
      // of its kind (Figures, walk 2); the dictionary's and the sign-off package's Overview figures «75 %, in parts»
      documents: ["Source-to-target specification for ETL: Topic: Statuses — 1 figure · names 5.5 pt · turned on the page · smaller than 6 pt: try one figure per frame, A3 paper, or the page outline on the canvas"],
    });
  });
});
