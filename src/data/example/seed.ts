// The help's example, InfoMapper's part (slice 48, step 2a; prototype 13b's `bikeModel()`): the organization "Example",
// the workspace "Example – Bike rental" (four-eyes on; Data Vault 2.0 mode on since fix/help-1-content), its two made-up
// people, the logical model (four concepts, five entities with their keys, business keys, foreign key copies and one
// calculated attribute), the sources
// BOOKING and FLEET with their classifications and two declared keys, the mappings (written by Alex Modeller, the approved
// ones approved by Sam Reviewer), the requirements BR-1 to BR-3, the four "Learn: …" projects and their canvases with the
// logical, source and requirement cards in one row (H3.1). Fix/help-1-content: Customer.phone with its mapping and
// Rental.status's rewritten rule are Alex's changes after the baseline "Stage 1 sign-off" (`EXAMPLE_CHANGED_AT`; the
// baseline itself is `addExampleBaseline`, `src/compose/example-seed.ts`). InfoCube's part is `addExampleStar`
// (`src/modules/infocube/data/example.ts`); `buildExampleDb` (`src/compose/example-seed.ts`) joins them.
//
// The viewer is not in the seed: every signed-in person reads the example as a Reader, added when it is read (step 2b).

import { DEFAULT_CANVAS_LOOK, type CanvasItem, type LogicalType, type MappingStatus, type RequirementKind, type RequirementPriority, type RequirementSeverity, type RequirementStatus } from "@/domain/types";
import type { ClassificationCode } from "@/domain/model/classifications";
import { parseColumnLines } from "@/domain/model/column-lines";
import { plainTextPair } from "@/domain/model/plain-text";
import type { BuiltinStereotypeCode } from "@/domain/model/stereotypes";
import type { DevDb } from "../local/schema";
import { normClassification } from "@/domain/model/classifications";
import { addBuiltinClassifications, addBuiltinStereotypes, addSeedClassificationLink, seedId } from "../local/seed-model";
import { EXAMPLE_APPROVED_AT, EXAMPLE_AT, EXAMPLE_IDS, EXAMPLE_PEOPLE, EXAMPLE_SOURCES_AT, exampleId, type ExampleCanvas, type ExampleProject } from "./ids";
import { addFirstImport } from "./imports";

const AT = EXAMPLE_AT;
const ALEX = EXAMPLE_PEOPLE.alex.id;
const SAM = EXAMPLE_PEOPLE.sam.id;
const WS = EXAMPLE_IDS.workspace;

type Flags = string; // "PK", "FK", "PII", "BK" (a column's classification, an attribute's flag), "TECH", "LK" (Link key: RENTAL.END_STATION_ID, whose key BOOKING does not declare; Łukasz, 11 December 2026), "GPS" (the workspace's own GPS data, slice 50), and "NN" (a column marked Not needed), combined with spaces
const has = (flags: Flags | undefined, flag: string) => (flags ?? "").split(" ").includes(flag);

/** A row's standard columns, written by Alex (or `by`). */
export const std = (key: string, by: string = ALEX, at: string = AT) => ({
  id: exampleId(key),
  workspace_id: WS,
  version: 1,
  created_at: at,
  created_by: by,
  updated_at: at,
  updated_by: by,
  deleted_at: null,
});

/**
 * What Alex added after the baseline "Stage 1 sign-off" (B1): Customer.phone and its mapping, at `EXAMPLE_CHANGED_AT`;
 * written by `addExampleLaterChanges` (`./later.ts`, slice 50), after the baseline is taken.
 */
export const ADDED_AFTER_SIGN_OFF = { attribute: "attribute:customer.phone", mapping: "mapping:customer.PHONE>customer.phone" } as const;
/**
 * The mapping whose rule Alex rewrote after the sign-off, and its rule as it was signed off (without the category filter);
 * with the rule he added the columns it reads, CODE's CATEGORY, CODE and LABEL, as inputs after STATUS_CD (Łukasz's
 * decision of 10 December 2026, option 1: the signed-off version had only STATUS_CD).
 */
export const REWRITTEN_AFTER_SIGN_OFF = {
  mapping: "mapping:rental.STATUS_CD>rental.status",
  rule: "The LABEL from CODE where CODE = STATUS_CD",
  newRule: "The LABEL from CODE where CATEGORY = 'RENTAL_STATUS' and CODE = STATUS_CD",
  addedInputs: ["code.CATEGORY", "code.CODE", "code.LABEL"],
} as const;

const CONCEPTS: [key: string, name: string, color: string, description: string][] = [
  ["cust", "Customer", "#2F7DD1", "People who rent bikes: their account and contact data."],
  ["rent", "Rental", "#0F8B8D", "One ride: a customer takes a bike at one station and returns it at another."],
  ["fleet", "Fleet", "#C0437A", "The bikes and their models, kept by the service team."],
  ["place", "Stations", "#5F8A2E", "Where bikes are taken and returned."],
];

const ENTITIES: [key: string, concept: string, name: string, stereotype: BuiltinStereotypeCode, definition: string][] = [
  ["customer", "cust", "Customer", "object", "A person with an account in the booking app."],
  ["station", "place", "Station", "object", "A docking station where a rental starts or ends."],
  ["bikemodel", "fleet", "Bike Model", "dictionary", "A model of bike: classic or e-bike."],
  ["bike", "fleet", "Bike", "object", "One physical bike, known by its serial number."],
  ["rental", "rent", "Rental", "link", "One ride of one customer on one bike, from a start station to an end station."],
];

/** The prototype's attributes, its types in the app's words (Integer → integer, Date → date, …). */
export const ATTRIBUTES: Record<string, [name: string, type: LogicalType, flags?: Flags][]> = {
  customer: [["customer_id", "integer", "PK"], ["customer_number", "string", "BK"], ["first_name", "string", "PII"], ["last_name", "string", "PII"], ["email", "string", "PII"], ["phone", "string", "PII"], ["home_district", "string"], ["created_at", "date"]],
  station: [["station_id", "integer", "PK"], ["station_code", "string", "BK"], ["station_name", "string"], ["district", "string"]],
  bikemodel: [["model_code", "string", "PK BK"], ["model_name", "string"], ["bike_type", "string"]],
  bike: [["serial_number", "string", "PK BK"], ["model_code", "string", "FK"], ["purchase_date", "date"]],
  rental: [
    ["rental_id", "integer", "PK"], ["rental_number", "string", "BK"], ["customer_id", "integer", "FK"], ["serial_number", "string", "FK"], ["start_station_id", "integer", "FK"], ["end_station_id", "integer", "FK"],
    ["start_time", "datetime"], ["end_time", "datetime"], ["duration_min", "integer"], ["price", "decimal"], ["distance_km", "decimal"], ["status", "string"],
  ],
};

/** Definitions of single attributes (the prototype's). */
const ATTRIBUTE_DEFINITIONS: Record<string, string> = {
  "customer.email": "The address the booking app sends receipts to. Personal data.",
  "rental.duration_min": "How long the ride took, in whole minutes.",
};

/** Foreign key copies (slice 10c): the copy and its original. */
const COPIES: [copy: string, original: string][] = [
  ["bike.model_code", "bikemodel.model_code"],
  ["rental.customer_id", "customer.customer_id"],
  ["rental.serial_number", "bike.serial_number"],
  ["rental.start_station_id", "station.station_id"],
  ["rental.end_station_id", "station.station_id"],
];

/** Calculated attributes of the logical model (slice 18): the attribute, its rule and its inputs of the same entity. */
const CALCULATIONS: [attribute: string, rule: string, inputs: string[]][] = [["rental.duration_min", "DATEDIFF(minute, start_time, end_time)", ["rental.start_time", "rental.end_time"]]];

/**
 * A source table as its system's first import brought it (slice 50: a file's format, the source's comment, when it was
 * imported). A column's "FK" says the source declares a key on it (`SOURCE_RELATIONSHIPS`): an import sets the flag only
 * then, so RENTAL.END_STATION_ID and CUSTOMER.REFERRED_BY, which BOOKING does not declare, carry none (slice 50, step 2).
 */
export const TABLES: [key: string, system: string, database: string, schema: string, name: string, rows: number, columns: [string, string, Flags?][], meta?: { file?: string; comment?: string; at?: string }][] = [
  ["customer", "BOOKING", "booking", "dbo", "CUSTOMER", 48210, [
    ["CUST_ID", "int", "PK"], ["CUST_NO", "varchar(12)", "BK"], ["FIRST_NAME", "nvarchar(50)", "PII"], ["LAST_NAME", "nvarchar(50)", "PII"],
    ["EMAIL", "varchar(120)", "PII"], ["PHONE", "varchar(20)", "PII"], ["HOME_DISTRICT", "nvarchar(40)"], ["REFERRED_BY", "int", "NN"], ["CREATED_BY", "varchar(30)", "TECH NN"], ["CREATED_AT", "datetime", "TECH"],
  ], { comment: "Customers with an account in the booking app." }],
  ["station", "BOOKING", "booking", "dbo", "STATION", 64, [["STATION_ID", "int", "PK"], ["STATION_CD", "varchar(6)", "BK"], ["STATION_NAME", "nvarchar(60)"], ["DISTRICT", "nvarchar(40)"]]],
  ["rental", "BOOKING", "booking", "dbo", "RENTAL", 912400, [
    ["RENTAL_ID", "bigint", "PK"], ["RENTAL_NO", "varchar(14)", "BK"], ["CUST_ID", "int", "FK"], ["BIKE_SERIAL", "varchar(16)"],
    ["START_STATION_ID", "int", "FK"], ["END_STATION_ID", "int", "LK"], ["START_TS", "datetime"], ["END_TS", "datetime"], ["PRICE", "decimal(8,2)"], ["DISTANCE_M", "int"], ["STATUS_CD", "varchar(3)"],
  ], { comment: "One row per rental, written when the bike is taken." }],
  ["code", "BOOKING", "booking", "dbo", "CODE", 140, [["CATEGORY", "varchar(30)", "PK"], ["CODE", "varchar(10)", "PK"], ["LABEL", "nvarchar(60)"]]],
  ["bike", "FLEET", "FLEET.xlsx", "Sheets", "BIKE", 1180, [["SERIAL_NO", "varchar(16)", "PK BK"], ["MODEL_CODE", "varchar(8)"], ["PURCHASED", "date"]]],
  ["bikemodel", "FLEET", "FLEET.xlsx", "Sheets", "BIKE_MODEL", 9, [["MODEL_CODE", "varchar(8)", "PK BK"], ["MODEL_NAME", "nvarchar(40)"], ["TYPE", "varchar(10)"]]],
  // slice 50 (Q4, D-B3): the city's open data as a CSV file, and the docks' status feed, both imported before the sign-off
  ["daily_weather", "WEATHER", "open-data", "weather", "DAILY_WEATHER", 21900, [
    ["OBS_DATE", "date"], ["DISTRICT", "varchar(40)"], ["TEMP_MIN_C", "decimal(4,1)"], ["TEMP_MAX_C", "decimal(4,1)"], ["PRECIP_MM", "decimal(5,1)"], ["WIND_SPEED_KMH", "decimal(4,1)"], ["WIND_DIR", "varchar(3)", "NN"],
  ], { file: "csv", at: EXAMPLE_SOURCES_AT.weather }],
  ["station_status", "DOCK_FEED", "dockfeed", "public", "STATION_STATUS", 1840000, [
    ["STATION_CD", "varchar(6)", "PK"], ["TS", "timestamptz", "PK"], ["BIKES_DOCKED", "int"], ["DOCKS_FREE", "int"], ["LAT", "numeric(9,6)", "GPS"], ["LON", "numeric(9,6)", "GPS"],
  ], { at: EXAMPLE_SOURCES_AT.dockFeed }],
];

/** The systems' first imports (slice 50, D-B3): channel, the label the import keeps, and when; their counts are the engine's. */
const FIRST_IMPORTS: [system: string, channel: "file" | "query", label: string, at: string][] = [
  ["BOOKING", "query", "pasted query result", AT],
  ["FLEET", "file", "FLEET.csv", AT],
  ["WEATHER", "file", "weather-columns.csv", EXAMPLE_SOURCES_AT.weather],
  ["DOCK_FEED", "query", "pasted query result", EXAMPLE_SOURCES_AT.dockFeed],
];

/** The workspace's own classification (slice 50, B6), on STATION_STATUS.LAT and LON. */
export const GPS_CLASSIFICATION = { code: "GPS", name: "GPS data", definition: "Latitude or longitude of a place, in decimal degrees." } as const;

/** The modeller's notes (slice 50, B7; written before the sign-off, D-B3). */
const NOTES = {
  table: ["rental", "Loaded every night at 02:00 from the booking app's replica; rentals still running have END_TS empty."],
  column: ["rental.STATUS_CD", "Three letters; see CODE, category RENTAL_STATUS."],
} as const;

/** The prototype's declared keys between source tables. */
const SOURCE_RELATIONSHIPS: [name: string, from: string, fromColumn: string, to: string, toColumn: string][] = [
  ["FK_RENTAL_CUSTOMER", "rental", "CUST_ID", "customer", "CUST_ID"],
  ["FK_RENTAL_START_STATION", "rental", "START_STATION_ID", "station", "STATION_ID"],
];

/** The prototype's mappings: approved unless named; a rule makes a transformation. */
export const MAPPINGS: [table: string, column: string, entity: string, attribute: string, status?: MappingStatus, rule?: string, note?: string][] = [
  ["customer", "CUST_ID", "customer", "customer_id"],
  ["customer", "CUST_NO", "customer", "customer_number"],
  ["customer", "FIRST_NAME", "customer", "first_name"],
  ["customer", "LAST_NAME", "customer", "last_name"],
  ["customer", "EMAIL", "customer", "email"],
  ["customer", "HOME_DISTRICT", "customer", "home_district"],
  ["customer", "CREATED_AT", "customer", "created_at", "approved", "CAST(CREATED_AT AS date)"],
  ["station", "STATION_ID", "station", "station_id"],
  ["station", "STATION_CD", "station", "station_code"],
  ["station", "STATION_NAME", "station", "station_name"],
  ["station", "DISTRICT", "station", "district"],
  ["bikemodel", "MODEL_CODE", "bikemodel", "model_code"],
  ["bikemodel", "MODEL_NAME", "bikemodel", "model_name"],
  ["bikemodel", "TYPE", "bikemodel", "bike_type", "approved", "CASE TYPE WHEN 'E' THEN 'E-bike' ELSE 'Classic' END"],
  ["bike", "SERIAL_NO", "bike", "serial_number"],
  ["bike", "MODEL_CODE", "bike", "model_code"],
  ["bike", "PURCHASED", "bike", "purchase_date"],
  ["rental", "RENTAL_ID", "rental", "rental_id"],
  ["rental", "RENTAL_NO", "rental", "rental_number"],
  ["rental", "CUST_ID", "rental", "customer_id"],
  ["rental", "BIKE_SERIAL", "rental", "serial_number"],
  ["rental", "START_STATION_ID", "rental", "start_station_id"],
  ["rental", "END_STATION_ID", "rental", "end_station_id"],
  ["rental", "START_TS", "rental", "start_time"],
  ["rental", "END_TS", "rental", "end_time"],
  ["rental", "PRICE", "rental", "price"],
  ["rental", "DISTANCE_M", "rental", "distance_km", "approved", "DISTANCE_M / 1000.0"],
  // as Sam approved it for the sign-off; Alex rewrites it on 9 December (`addExampleLaterChanges`)
  ["rental", "STATUS_CD", "rental", "status", "approved", REWRITTEN_AFTER_SIGN_OFF.rule, "CODE holds every code list of the booking app; the category picks the right one."],
];

/** The logical relationships: the first end 1..1, the second 0..n; a role at the first end where the prototype has one. */
const RELATIONSHIPS: [key: string, from: string, to: string, label: string, fromRole: string | null][] = [
  ["cust-rental", "customer", "rental", "rents", null],
  ["bike-rental", "bike", "rental", "is ridden in", null],
  ["start", "station", "rental", "starts", "Start station"],
  ["end", "station", "rental", "ends", "End station"],
  ["model-bike", "bikemodel", "bike", "classifies", null],
];

const REQUIREMENTS: { key: string; kind: RequirementKind; name: string; description: string; status: RequirementStatus; priority: RequirementPriority; owner: string; parent?: string; expression?: string; severity?: RequirementSeverity; links: string[] }[] = [
  { key: "BR-1", kind: "need", name: "Revenue per station per month", description: "Operations want revenue per start station per calendar month, to decide where to add bikes.", status: "agreed", priority: "must", owner: "Operations team", links: ["entity:rental"] },
  { key: "BR-2", kind: "data", parent: "BR-1", name: "Price, start station and start time for every rental", description: "Every rental has its price, its start station and its start time.", status: "agreed", priority: "must", owner: "Operations team", links: ["attribute:rental.price", "attribute:rental.start_station_id", "attribute:rental.start_time"] },
  { key: "BR-3", kind: "dq_rule", name: "Customer email has a valid format", description: "An email has one @ and a dot in the domain.", expression: "email LIKE '%_@_%._%'", severity: "warn", status: "agreed", priority: "should", owner: "Data steward", links: ["attribute:customer.email"] },
];

/** The projects (H5.7) with their canvases in tab order. */
const PROJECTS: [key: ExampleProject, name: string, description: string, canvases: ExampleCanvas[]][] = [
  ["a", "Learn: A Getting started", "The small core: two sources, five entities and the Rental star.", ["overview"]],
  ["b", "Learn: B Sources", "Four source systems, their imports and re-imports, and what is left to resolve.", ["sources", "reimport", "states", "relationships", "classifications", "notes", "dvreading"]],
  ["c", "Learn: C The logical model", "Keys, foreign key copies and calculated attributes.", ["keys", "calc"]],
  ["d", "Learn: D Mappings", "Direct copies, transformations and several inputs.", ["direct", "transform", "inputs"]],
  ["g", "Learn: G InfoCube", "The Rental star: grain, measures, history, roles and the unknown member.", ["fact", "measures", "scd", "roles", "unknown"]],
];

/**
 * The canvases' names and InfoMapper's cards on them, in one row (H3.1), at the prototype's places: logical entities,
 * source tables and requirement cards. InfoCube's cards are in `addExampleStar`'s layout.
 */
export const EXAMPLE_CANVAS_LAYOUT: Record<ExampleCanvas, { name: string; entities?: Record<string, [number, number]>; tables?: Record<string, [number, number]>; requirements?: Record<string, [number, number]> }> = {
  overview: { name: "Overview: logical model", entities: { bikemodel: [40, 40], bike: [420, 40], rental: [800, 40], customer: [1180, 40], station: [1560, 40] }, requirements: { "BR-3": [1560, 300] } },
  // slice 50: one card per table of the four systems, in two rows of four (`EXAMPLE_TWO_ROW_CANVASES`): BOOKING's four,
  // then FLEET's two, WEATHER's and DOCK_FEED's. Every term topic of chapter B has a canvas of its own (fix/help-2a-canvases,
  // Łukasz's option (a)), holding only what its topic is about: its figure is that canvas.
  sources: {
    name: "Topic: Source systems",
    tables: { customer: [40, 40], station: [420, 40], rental: [800, 40], code: [1180, 40], bike: [40, 480], bikemodel: [420, 480], daily_weather: [800, 480], station_status: [1180, 480] },
  },
  reimport: { name: "Topic: Re-import", tables: { bike: [40, 40] }, entities: { bike: [420, 40] } },
  states: { name: "Topic: Column states", tables: { customer: [40, 40], bike: [420, 40], daily_weather: [800, 40] } },
  relationships: { name: "Topic: Source relationships", tables: { customer: [40, 40], station: [420, 40], rental: [800, 40] }, entities: { rental: [1180, 40] } },
  classifications: { name: "Topic: Classifications", tables: { customer: [40, 40], station_status: [420, 40] } },
  notes: { name: "Topic: Notes", tables: { rental: [40, 40] } },
  dvreading: { name: "Topic: Data Vault reading", tables: { rental: [40, 40], bike: [420, 40], station_status: [800, 40] } },
  direct: { name: "Topic: Direct copy", entities: { customer: [440, 40] }, tables: { customer: [40, 40] } },
  transform: { name: "Topic: Transformation", entities: { rental: [800, 40] }, tables: { code: [40, 40], rental: [420, 40] } },
  inputs: { name: "Topic: Several inputs", entities: { customer: [40, 40] } },
  calc: { name: "Topic: Calculated attribute", entities: { rental: [440, 40] }, tables: { rental: [40, 40] } },
  keys: { name: "Topic: Keys and copies", entities: { bikemodel: [420, 40], bike: [800, 40], rental: [1180, 40] }, tables: { bikemodel: [40, 40] } },
  fact: { name: "Topic: Fact and grain", entities: { rental: [40, 40] } },
  measures: { name: "Topic: Measures", entities: { rental: [40, 40] } },
  scd: { name: "Topic: History (SCD)", entities: { customer: [40, 40] } },
  roles: { name: "Topic: Role-playing dimensions" },
  unknown: { name: "Topic: Unknown member", entities: { bikemodel: [40, 40], bike: [420, 40] } },
};

/** The attribute at `index` of an entity in `ATTRIBUTES`, written by Alex at `at`. */
export function exampleAttribute(entity: string, index: number, at: string) {
  const [attr, type, flags] = ATTRIBUTES[entity]![index]!;
  const definition = plainTextPair(ATTRIBUTE_DEFINITIONS[`${entity}.${attr}`]);
  return {
    ...std(`attribute:${entity}.${attr}`, ALEX, at),
    entity_id: exampleId(`entity:${entity}`),
    name: attr,
    alias: null,
    sort_order: index,
    data_type: type,
    custom_type: null,
    type_length: null,
    type_precision: null,
    type_scale: null,
    is_primary_key: has(flags, "PK"),
    is_foreign_key: has(flags, "FK"),
    is_business_key: has(flags, "BK"),
    is_pii: has(flags, "PII"),
    is_nullable: !has(flags, "PK") && !has(flags, "FK"),
    definition_html: definition.html,
    definition_text: definition.text,
    copied_from_attribute_id: null,
    is_calculated: false,
    calc_rule: null,
  };
}

/** A mapping of `MAPPINGS` with its one input, written by Alex at `at`; an approved one approved by Sam (H5.10). */
export function addExampleMapping(db: DevDb, [table, column, entity, attr, status = "approved", rule, note]: (typeof MAPPINGS)[number], at: string): void {
  const key = `mapping:${table}.${column}>${entity}.${attr}`;
  const text = plainTextPair(note);
  const approved = status === "approved";
  db.mapping.push({
    ...std(key, ALEX, at),
    ...(approved ? { version: 2, updated_at: EXAMPLE_APPROVED_AT, updated_by: SAM } : {}),
    attribute_id: exampleId(`attribute:${entity}.${attr}`),
    kind: rule ? "transform" : "direct",
    rule_expression: rule ?? null,
    status,
    note_html: text.html,
    note_text: text.text,
    approved_by: approved ? SAM : null,
    approved_at: approved ? EXAMPLE_APPROVED_AT : null,
    review_reason: null,
  });
  db.mapping_input.push({ ...std(`${key}#0`, ALEX, at), mapping_id: exampleId(key), source_column_id: exampleId(`column:${table}.${column}`), sort_order: 0 });
}

/**
 * The one exception to H3.1's single row (Łukasz, 11 December 2026, slice 50): the canvas and why. The help's tests read
 * it, so no other canvas may leave its row.
 */
export const EXAMPLE_TWO_ROW_CANVASES: Readonly<Partial<Record<ExampleCanvas, string>>> = {
  sources: "eight tables of four systems: in one row the help's figure is too small to read, so two rows of four, one system's tables together where they fit",
};

/** A card on a canvas (an entity, a source table or a requirement), its id from the canvas and the object's key. */
export function exampleCard(canvas: ExampleCanvas, key: string, target: Pick<CanvasItem, "entity_id" | "source_table_id" | "requirement_id">, [x, y]: readonly [number, number]): CanvasItem {
  return {
    ...std(`card:${canvas}:${key}`),
    canvas_id: EXAMPLE_IDS.canvas(canvas),
    ...target,
    x,
    y,
    width: null,
    collapsed: false,
    row_filter: "all",
    frame_id: null,
    live_level: null,
    entity_names: null,
    attribute_names: null,
  };
}

/** Adds InfoMapper's part of the example to an empty file. */
export function addExampleModel(db: DevDb): void {
  const id = exampleId;
  const { alex, sam } = EXAMPLE_PEOPLE;
  for (const person of [alex, sam]) db.app_user.push({ ...person, created_at: AT, last_seen_at: null });

  db.organization.push({ id: EXAMPLE_IDS.organization, name: "Example", version: 1, created_at: AT, created_by: ALEX, updated_at: AT, updated_by: ALEX, deleted_at: null });
  for (const person of [alex, sam]) db.organization_member.push({ organization_id: EXAMPLE_IDS.organization, user_id: person.id, role: "member", created_at: AT });

  db.workspace.push({
    id: WS,
    organization_id: EXAMPLE_IDS.organization,
    name: "Example – Bike rental",
    client_name: "Example",
    description: "The help's example: one bike rental model, the same for everyone and read-only. It grows with the app.",
    doc_language: "en",
    dv2_mode: true,
    four_eyes: true,
    infocube: false,
    infodoc: false,
    catalog_shown: false,
    naming_conventions: null,
    archived_at: null,
    archived_by: null,
    requirement_key_next: REQUIREMENTS.length + 1,
    version: 1,
    created_at: AT,
    created_by: ALEX,
    updated_at: AT,
    updated_by: ALEX,
    deleted_at: null,
  });
  addBuiltinClassifications(db, WS, ALEX, AT, "en");
  addBuiltinStereotypes(db, WS, ALEX, AT, "en");
  db.workspace_member.push(
    { workspace_id: WS, user_id: alex.id, role: "modeler", added_by: ALEX, created_at: AT },
    { workspace_id: WS, user_id: sam.id, role: "reviewer", added_by: ALEX, created_at: AT },
  );

  CONCEPTS.forEach(([key, name, color, description], i) => {
    const text = plainTextPair(description);
    db.concept.push({ ...std(`concept:${key}`), name, description_html: text.html, description_text: text.text, color, sort_order: i });
  });

  for (const [key, concept, name, stereotype, definition] of ENTITIES) {
    const text = plainTextPair(definition);
    db.entity.push({ ...std(`entity:${key}`), concept_id: id(`concept:${concept}`), name, alias: null, model_level: "logical", stereotype, definition_html: text.html, definition_text: text.text });
    ATTRIBUTES[key]!.forEach((_, i) => {
      // Customer.phone came after the sign-off (`addExampleLaterChanges`)
      if (`attribute:${key}.${ATTRIBUTES[key]![i]![0]}` !== ADDED_AFTER_SIGN_OFF.attribute) db.attribute.push(exampleAttribute(key, i, AT));
    });
  }
  const attribute = (key: string) => {
    const row = db.attribute.find((a) => a.id === id(`attribute:${key}`));
    if (!row) throw new Error(`Example: no attribute ${key}`);
    return row;
  };
  for (const [copy, original] of COPIES) attribute(copy).copied_from_attribute_id = id(`attribute:${original}`);
  for (const [key, rule, inputs] of CALCULATIONS) {
    Object.assign(attribute(key), { is_calculated: true, calc_rule: rule });
    inputs.forEach((input, i) => db.attribute_input.push({ ...std(`attribute-input:${key}<${input}`), attribute_id: id(`attribute:${key}`), input_attribute_id: id(`attribute:${input}`), sort_order: i }));
  }

  for (const system of [...new Set(TABLES.map((t) => t[1]))]) {
    const at = TABLES.find((t) => t[1] === system)![7]?.at ?? AT;
    db.source_system.push({ ...std(`system:${system}`, ALEX, at), name: system, description: null });
  }
  // the workspace's own classification GPS data (slice 50, B6), made with DOCK_FEED's import
  db.classification.push({
    ...std(`classification:${GPS_CLASSIFICATION.code}`, ALEX, EXAMPLE_SOURCES_AT.dockFeed),
    id: seedId(WS, `classification:${GPS_CLASSIFICATION.code}`),
    code: GPS_CLASSIFICATION.code,
    name: GPS_CLASSIFICATION.name,
    name_key: normClassification(GPS_CLASSIFICATION.name),
    scope: "column",
    origin: "own",
    definition: GPS_CLASSIFICATION.definition,
  });
  for (const [key, system, database, schema, name, rows, columns, meta] of TABLES) {
    const at = meta?.at ?? AT;
    db.source_table.push({
      ...std(`table:${key}`, ALEX, at),
      source_system_id: id(`system:${system}`),
      database_name: database,
      schema_name: schema,
      name,
      object_type: meta?.file ? "file" : "table",
      file_format: meta?.file ?? null,
      row_count: rows,
      comment: meta?.comment ?? null,
      note_html: null,
      note_text: null,
      missing_since: null,
      retired_since: null,
    });
    const parsed = parseColumnLines(columns.map(([n, t]) => `${n} ${t}`).join("\n"));
    if (!parsed.ok) throw new Error(`Example table ${name}: ${parsed.error.message}`);
    parsed.columns.forEach((c, i) => {
      const flags = columns[i]![2];
      db.source_column.push({
        ...std(`column:${key}.${c.name}`, ALEX, at),
        source_table_id: id(`table:${key}`),
        ...c,
        ordinal: i + 1,
        is_nullable: !has(flags, "PK"),
        is_primary_key: has(flags, "PK"),
        is_foreign_key: has(flags, "FK"),
        default_value: null,
        comment: null,
        note_html: null,
        note_text: null,
        missing_since: null,
        retired_since: null,
        // step 2a, G7: left out on purpose; Help 2 ("A relationship to itself") maps REFERRED_BY and clears its mark
        not_needed: has(flags, "NN"),
      });
      for (const code of ["BK", "PII", "TECH", "LK", "GPS"] as const) {
        if (has(flags, code)) addSeedClassificationLink(db, WS, ALEX, at, code as ClassificationCode, { columnId: id(`column:${key}.${c.name}`) });
      }
    });
  }
  // the notes (B7), written before the sign-off
  const noted = <R extends { version: number; updated_at: string; note_html: string | null; note_text: string | null }>(row: R | undefined, text: string) => {
    if (!row) throw new Error("Example: no row for a note");
    const note = plainTextPair(text);
    Object.assign(row, { version: row.version + 1, updated_at: EXAMPLE_SOURCES_AT.notes, note_html: note.html, note_text: note.text });
  };
  noted(db.source_table.find((t) => t.id === id(`table:${NOTES.table[0]}`)), NOTES.table[1]);
  noted(db.source_column.find((c) => c.id === id(`column:${NOTES.column[0]}`)), NOTES.column[1]);

  for (const [name, from, fromColumn, to, toColumn] of SOURCE_RELATIONSHIPS) {
    const key = `source-relationship:${from}.${name}`;
    db.source_relationship.push({ ...std(key), source_table_id: id(`table:${from}`), to_source_table_id: id(`table:${to}`), name, kind: "declared", missing_since: null });
    db.source_relationship_column.push({ ...std(`${key}#0`), source_relationship_id: id(key), from_column_id: id(`column:${from}.${fromColumn}`), to_column_id: id(`column:${to}.${toColumn}`), sort_order: 0 });
  }

  // written by Alex; an approved one approved by Sam, its last change (H5.10: four-eyes on, the author never approves)
  for (const m of MAPPINGS) addExampleMapping(db, m, AT);

  // each system's first import, its counts the engine's (slice 50, Q1): after the tables it brought
  for (const [system, channel, label, at] of FIRST_IMPORTS) addFirstImport(db, { systemId: id(`system:${system}`), channel, label, at, by: ALEX });

  for (const [key, from, to, label, fromRole] of RELATIONSHIPS) {
    db.relationship.push({
      ...std(`relationship:${key}`),
      from_entity_id: id(`entity:${from}`),
      to_entity_id: id(`entity:${to}`),
      label,
      from_min: 1,
      from_max: "1",
      to_min: 0,
      to_max: "n",
      description: null,
      from_role: fromRole,
      to_role: null,
    });
  }

  for (const r of REQUIREMENTS) {
    const text = plainTextPair(r.description);
    db.requirement.push({
      ...std(`requirement:${r.key}`),
      key: r.key,
      kind: r.kind,
      name: r.name,
      description_html: text.html,
      description_text: text.text,
      expression: r.expression ?? null,
      severity: r.severity ?? null,
      status: r.status,
      priority: r.priority,
      owner_name: r.owner,
      external_ref: null,
      parent_id: r.parent ? id(`requirement:${r.parent}`) : null,
    });
    for (const link of r.links) {
      const [kind, target] = [link.slice(0, link.indexOf(":")), link.slice(link.indexOf(":") + 1)];
      db.requirement_link.push({
        ...std(`requirement-link:${r.key}>${link}`),
        requirement_id: id(`requirement:${r.key}`),
        entity_id: kind === "entity" ? id(`entity:${target}`) : null,
        attribute_id: kind === "attribute" ? id(`attribute:${target}`) : null,
        mapping_id: null,
        source_table_id: null,
        source_column_id: null,
      });
    }
  }

  for (const [key, name, description, canvases] of PROJECTS) {
    db.project.push({ ...std(`project:${key}`), id: EXAMPLE_IDS.project(key), name, description });
    canvases.forEach((canvas, i) => {
      if (!db.canvas.some((c) => c.id === EXAMPLE_IDS.canvas(canvas))) {
        db.canvas.push({ ...std(`canvas:${canvas}`), id: EXAMPLE_IDS.canvas(canvas), name: EXAMPLE_CANVAS_LAYOUT[canvas].name, live_label_id: null, look: { ...DEFAULT_CANVAS_LOOK }, entity_names: null, attribute_names: null });
      }
      db.project_canvas.push({ project_id: EXAMPLE_IDS.project(key), canvas_id: EXAMPLE_IDS.canvas(canvas), workspace_id: WS, sort_order: i, added_at: AT, added_by: ALEX });
    });
  }
  for (const [canvas, layout] of Object.entries(EXAMPLE_CANVAS_LAYOUT) as [ExampleCanvas, (typeof EXAMPLE_CANVAS_LAYOUT)[ExampleCanvas]][]) {
    for (const [key, xy] of Object.entries(layout.entities ?? {})) db.canvas_item.push(exampleCard(canvas, `entity:${key}`, { entity_id: id(`entity:${key}`), source_table_id: null, requirement_id: null }, xy));
    for (const [key, xy] of Object.entries(layout.tables ?? {})) db.canvas_item.push(exampleCard(canvas, `table:${key}`, { entity_id: null, source_table_id: id(`table:${key}`), requirement_id: null }, xy));
    for (const [key, xy] of Object.entries(layout.requirements ?? {})) db.canvas_item.push(exampleCard(canvas, `requirement:${key}`, { entity_id: null, source_table_id: null, requirement_id: id(`requirement:${key}`) }, xy));
  }
}
