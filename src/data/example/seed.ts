// The help's example, InfoMapper's part (slice 48, step 2a; prototype 13b's `bikeModel()`): the organization "Example",
// the workspace "Example – Bike rental" (four-eyes on; Data Vault 2.0 mode on since fix/help-1-content), its two made-up
// people, the logical model (four concepts, five entities with their keys, business keys, foreign key copies and one
// calculated attribute; slice 53: Station Status, Bike Repair and Maintenance Visit for chapter G), the sources
// BOOKING and FLEET (slice 53: with REPAIR and VISIT) with their classifications and two declared keys, the mappings (written by Alex Modeller, the approved
// ones approved by Sam Reviewer), the requirements BR-1 to BR-8 (slice 55: BR-4 to BR-8 for chapter E), the "Learn: …" projects and their canvases with the
// logical, source and requirement cards in one row (H3.1). Fix/help-1-content: Customer.phone with its mapping and
// Rental.status's rewritten rule are Alex's changes after the baseline "Stage 1 sign-off" (`EXAMPLE_CHANGED_AT`; the
// baseline itself is `addExampleBaseline`, `src/compose/example-seed.ts`). InfoCube's part is `addExampleStar`
// (`src/modules/infocube/data/example.ts`); `buildExampleDb` (`src/compose/example-seed.ts`) joins them.
//
// The viewer is not in the seed: every signed-in person reads the example as a Reader, added when it is read (step 2b).

import { CORE_DATA_WAREHOUSE } from "@/domain/model/naming";
import { DEFAULT_CANVAS_LOOK, type AttributeType, type CanvasItem, type LogicalType, type MappingStatus, type RequirementKind, type RequirementPriority, type RequirementSeverity, type RequirementStatus } from "@/domain/types";
import type { ClassificationCode } from "@/domain/model/classifications";
import { parseColumnLines } from "@/domain/model/column-lines";
import { logicalTypeOf } from "@/domain/model/type-check";
import { plainTextPair } from "@/domain/model/plain-text";
import { sanitizeRich } from "@/domain/model/rich-text";
import type { BuiltinStereotypeCode } from "@/domain/model/stereotypes";
import type { DevDb } from "../local/schema";
import { normClassification } from "@/domain/model/classifications";
import { addBuiltinClassifications, addBuiltinStereotypes, addSeedClassificationLink, seedId } from "../local/seed-model";
import { EXAMPLE_APPROVED_AT, EXAMPLE_AT, EXAMPLE_IDS, EXAMPLE_MODEL_AT, EXAMPLE_PEOPLE, EXAMPLE_SOURCES_AT, exampleId, type ExampleCanvas, type ExampleProject } from "./ids";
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
  // slice 51 (D-C1): in the words C1's walk-through quotes
  ["cust", "Customer", "#2F7DD1", "People who hold an account and rent bikes: their account, contact data and who referred them."],
  ["rent", "Rental", "#0F8B8D", "One ride: a customer takes a bike at one station and returns it at another."],
  ["fleet", "Fleet", "#C0437A", "The bikes and their models, kept by the service team."],
  ["place", "Stations", "#5F8A2E", "Where bikes are taken and returned."],
];

const ENTITIES: [key: string, concept: string, name: string, stereotype: BuiltinStereotypeCode, definition: string][] = [
  ["customer", "cust", "Customer", "object", "A person with an account in the booking app."],
  ["station", "place", "Station", "object", "A docking station where a rental starts or ends."],
  ["bikemodel", "fleet", "Bike Model", "dictionary", "A model of bike: classic or e-bike."],
  ["bike", "fleet", "Bike", "object", "One physical bike, known by its serial number."],
  // slice 51 (D-C1): in the words C2's walk-through quotes
  ["rental", "rent", "Rental", "link", "One hire of one bike by one customer, from taking it at a station to returning it."],
  // slice 51 (Help 2b, C9 and C10): a Context entity and an Informative one, both of the concept Stations
  ["weather", "place", "Weather", "context", "The weather in one district of the city on one day, from the city's open data. Rentals meet it through the start station's district and the day the ride starts; there is no key relationship."],
  ["report", "place", "City Mobility Report", "informative", "The city's monthly report per station: rentals, revenue, bikes docked and rainy days, sent to the city's mobility office by the 10th of the next month."],
  // slice 53 (Help 3, D-G6, D-H6): what chapter G's new facts are built on; a star reads the logical model only
  ["stationstatus", "place", "Station Status", "context", "How many bikes stood at a station and how many docks were free, as the dock feed reported it at a moment."],
  ["bikerepair", "fleet", "Bike Repair", "object", "One repair of one bike, from the day the fault was reported to the day the bike was back in the fleet."],
  ["visit", "place", "Maintenance Visit", "object", "One visit of the service team to a station: a check, a cleaning or a repair on site."],
];

/** When an entity and its attributes were written (slice 51, D-T3): the core at `EXAMPLE_AT`, Weather and the report later. */
const ENTITY_AT: Record<string, string> = { weather: EXAMPLE_MODEL_AT.weather, report: EXAMPLE_MODEL_AT.report, stationstatus: EXAMPLE_MODEL_AT.stationStatus };
/** When Sam approved an entity's mappings: the core's at `EXAMPLE_APPROVED_AT`, Weather's and the report's later. */
const APPROVED_AT: Record<string, string> = { weather: EXAMPLE_MODEL_AT.approved, report: EXAMPLE_MODEL_AT.approved, stationstatus: EXAMPLE_MODEL_AT.approved };

/** Aliases (slice 51, C5): entities and attributes, shown on the canvas Topic: Aliases. */
const ENTITY_ALIASES: Record<string, string> = { customer: "Rider", station: "Dock" };
const ATTRIBUTE_ALIASES: Record<string, string> = { "rental.duration_min": "Ride time (min)" };

/** The prototype's attributes, its types in the app's words (Integer → integer, Date → date, …). */
export const ATTRIBUTES: Record<string, [name: string, type: LogicalType, flags?: Flags][]> = {
  // slice 51: referred_by (C8, a copy of customer_id), Station.geo_point (C3, a custom type; slice 52: fed only by two Drafts)
  customer: [["customer_id", "integer", "PK"], ["customer_number", "string", "BK"], ["first_name", "string", "PII"], ["last_name", "string", "PII"], ["email", "string", "PII"], ["phone", "string", "PII"], ["home_district", "string"], ["created_at", "date"], ["referred_by", "integer", "FK"]],
  station: [["station_id", "integer", "PK"], ["station_code", "string", "BK"], ["station_name", "string"], ["district", "string"], ["geo_point", "custom"]],
  bikemodel: [["model_code", "string", "PK BK"], ["model_name", "string"], ["bike_type", "string"]],
  bike: [["serial_number", "string", "PK BK"], ["model_code", "string", "FK"], ["purchase_date", "date"]],
  rental: [
    ["rental_id", "integer", "PK"], ["rental_number", "string", "BK"], ["customer_id", "integer", "FK"], ["serial_number", "string", "FK"], ["start_station_id", "integer", "FK"], ["end_station_id", "integer", "FK"],
    ["start_time", "datetime"], ["end_time", "datetime"], ["duration_min", "integer"], ["price", "decimal"], ["distance_km", "decimal"], ["status", "string"],
  ],
  // slice 51 (C9): one row per district and day
  weather: [["obs_date", "date", "PK"], ["district", "string", "PK"], ["temp_min_c", "decimal"], ["temp_max_c", "decimal"], ["precip_mm", "decimal"], ["wind_speed_kmh", "decimal"]],
  // slice 51 (C10, D-C2, D-C3): one row per station and month; station_id the relationship's key, station_code the city's
  report: [["station_id", "integer", "PK FK"], ["station_code", "string"], ["month", "date", "PK"], ["rentals", "integer"], ["revenue", "decimal"], ["avg_bikes_docked", "decimal"], ["rainy_days", "integer"]],
  // slice 53 (D-H1): station_id a copy of Station.station_id, so the relationship has its copied key
  stationstatus: [["station_id", "integer", "PK FK"], ["observed_at", "datetime", "PK"], ["bikes_docked", "integer"], ["docks_free", "integer"]],
  bikerepair: [["repair_id", "string", "PK"], ["serial_number", "string", "FK"], ["reported_on", "date"], ["repaired_on", "date"], ["back_in_fleet_on", "date"], ["fault", "string"], ["cost", "decimal"]],
  visit: [["visit_id", "string", "PK"], ["station_id", "integer", "FK"], ["visit_date", "date"], ["visit_type", "string"]],
};

/** Definitions of the attributes: the prototype's two, and every other one since slice 51 (D-C1), in the business's words. */
const ATTRIBUTE_DEFINITIONS: Record<string, string> = {
  "customer.customer_id": "The booking app's own number for a customer; never shown to the customer.",
  "customer.customer_number": "The number on the customer's card and in every e-mail: what the service desk asks for.",
  "customer.first_name": "The customer's first name, as given when the account was opened.",
  "customer.last_name": "The customer's last name, as given when the account was opened.",
  "customer.email": "The address the booking app sends receipts to. Personal data.",
  "customer.phone": "The mobile number the app sends ride codes to.",
  "customer.home_district": "The city district the customer gave as home; used to plan new stations.",
  "customer.created_at": "The day the account was opened.",
  "customer.referred_by": "The customer who recommended this one, if any.",
  "station.station_id": "The booking app's own number for a station.",
  "station.station_code": "The code painted on the station's first dock; never reused.",
  "station.station_name": "The station's name as the app shows it, usually a street or a square.",
  "station.district": "The city district the station stands in, as the city names its districts.",
  // slice 52 (D-E7): no longer "No source gives it yet." (Alex's two Drafts read LAT and LON)
  "station.geo_point": "Where the station stands on the map.",
  "bikemodel.model_code": "The fleet team's code for a model of bike.",
  "bikemodel.model_name": "The model's name as the manufacturer sells it.",
  "bikemodel.bike_type": "Classic or E-bike.",
  "bike.serial_number": "The number on the frame, given by the manufacturer.",
  "bike.model_code": "The bike's model.",
  "bike.purchase_date": "The day the fleet team bought the bike.",
  "rental.rental_id": "The booking app's own number for a rental.",
  "rental.rental_number": "The number on the customer's receipt.",
  "rental.customer_id": "Who rented the bike.",
  "rental.serial_number": "Which bike was ridden.",
  "rental.start_station_id": "Where the ride started: the station in the role Start station.",
  "rental.end_station_id": "Where the ride ended: the station in the role End station.",
  "rental.start_time": "When the bike was taken from its dock.",
  "rental.end_time": "When the bike was returned to a dock. Empty while the ride runs.",
  "rental.duration_min": "How long the ride took, in whole minutes.",
  "rental.price": "What the customer paid for the ride, in euros, after any discount.",
  "rental.distance_km": "How far the bike went, from its GPS, in kilometres.",
  "rental.status": "Where the rental stands, in the business's words: running, finished or cancelled.",
  "weather.obs_date": "The day the weather was observed.",
  "weather.district": "The city district the observation is for, as the city names its districts.",
  "weather.temp_min_c": "The lowest temperature of the day, in degrees Celsius.",
  "weather.temp_max_c": "The highest temperature of the day, in degrees Celsius.",
  "weather.precip_mm": "Rain and snow over the day, in millimetres.",
  // slice 66 (D-S9): weather.wind_speed_kmh has none on purpose, the one line of the guide «Not finished yet»
  "report.station_id": "The station reported on.",
  "report.station_code": "The station's code, as the city knows it.",
  "report.month": "The month reported on, as its first day.",
  "report.rentals": "How many rentals started at the station in the month.",
  "report.revenue": "What those rentals earned, in euros.",
  "report.avg_bikes_docked": "How many bikes stood at the station on average over the month.",
  "report.rainy_days": "Days of the month with at least 1 mm of rain in the station's district.",
  // slice 53 (Help 3)
  "stationstatus.station_id": "The station reported on.",
  "stationstatus.observed_at": "When the dock feed reported the station's status.",
  "stationstatus.bikes_docked": "How many bikes stood in the station's docks at that moment.",
  "stationstatus.docks_free": "How many of the station's docks were empty at that moment.",
  "bikerepair.repair_id": "The service team's number for a repair.",
  "bikerepair.serial_number": "The bike repaired.",
  "bikerepair.reported_on": "The day the fault was reported.",
  "bikerepair.repaired_on": "The day the repair was finished. Empty while the bike is in the workshop.",
  "bikerepair.back_in_fleet_on": "The day the bike stood at a station again. Empty until then.",
  "bikerepair.fault": "What was wrong, in the service team's words.",
  "bikerepair.cost": "What the repair cost, in euros: parts and work.",
  "visit.visit_id": "The service team's number for a visit.",
  "visit.station_id": "The station visited.",
  "visit.visit_date": "The day of the visit.",
  "visit.visit_type": "What the team did: check, cleaning or repair.",
};

/** Foreign key copies (slice 10c): the copy and its original. */
const COPIES: [copy: string, original: string][] = [
  ["bike.model_code", "bikemodel.model_code"],
  ["rental.customer_id", "customer.customer_id"],
  ["rental.serial_number", "bike.serial_number"],
  ["rental.start_station_id", "station.station_id"],
  ["rental.end_station_id", "station.station_id"],
  // slice 51: a key's copy into its own entity (C8), a key's and a business key's copy into the report (C4, D-C2)
  ["customer.referred_by", "customer.customer_id"],
  ["report.station_id", "station.station_id"],
  ["report.station_code", "station.station_code"],
  // slice 53 (D-H1): the keys of the three entities chapter G's facts are built on
  ["stationstatus.station_id", "station.station_id"],
  ["bikerepair.serial_number", "bike.serial_number"],
  ["visit.station_id", "station.station_id"],
];

/**
 * Types given by hand (slice 51, D-T2): every other attribute takes its mapped column's type and parameters by the app's
 * own rule (`logicalTypeOf`, a column dropped on a card's header), a copy its original's. Bike.serial_number has room for
 * SERIAL_NO before and after FLEET's re-import (varchar(16), varchar(20); D-C4); a transformation's target its own;
 * Station.geo_point a custom type.
 */
const TYPE_GIVEN: Record<string, Partial<AttributeType>> = {
  "bike.serial_number": { type_length: 20 },
  // its mapping from PHONE varchar(20) is Alex's after the sign-off (`later.ts`), so not in `MAPPINGS`
  "customer.phone": { type_length: 20 },
  "bikemodel.bike_type": { type_length: 10 },
  "rental.distance_km": { type_precision: 9, type_scale: 3 },
  "rental.status": { type_length: 60 },
  "station.geo_point": { custom_type: "geography" },
  "report.revenue": { type_precision: 12, type_scale: 2 },
  "report.avg_bikes_docked": { type_precision: 6, type_scale: 1 },
};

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
    ["EMAIL", "varchar(120)", "PII"], ["PHONE", "varchar(20)", "PII"], ["HOME_DISTRICT", "nvarchar(40)"], ["REFERRED_BY", "int"], ["CREATED_BY", "varchar(30)", "TECH NN"], ["CREATED_AT", "datetime", "TECH"],
  ], { comment: "Customers with an account in the booking app." }],
  ["station", "BOOKING", "booking", "dbo", "STATION", 64, [["STATION_ID", "int", "PK"], ["STATION_CD", "varchar(6)", "BK"], ["STATION_NAME", "nvarchar(60)"], ["DISTRICT", "nvarchar(40)"]]],
  ["rental", "BOOKING", "booking", "dbo", "RENTAL", 912400, [
    ["RENTAL_ID", "bigint", "PK"], ["RENTAL_NO", "varchar(14)", "BK"], ["CUST_ID", "int", "FK"], ["BIKE_SERIAL", "varchar(16)"],
    ["START_STATION_ID", "int", "FK"], ["END_STATION_ID", "int", "LK"], ["START_TS", "datetime"], ["END_TS", "datetime"], ["PRICE", "decimal(8,2)"], ["DISTANCE_M", "int"], ["STATUS_CD", "varchar(3)"],
  ], { comment: "One row per rental, written when the bike is taken." }],
  ["code", "BOOKING", "booking", "dbo", "CODE", 140, [["CATEGORY", "varchar(30)", "PK"], ["CODE", "varchar(10)", "PK"], ["LABEL", "nvarchar(60)"]]],
  ["bike", "FLEET", "FLEET.xlsx", "Sheets", "BIKE", 1180, [["SERIAL_NO", "varchar(16)", "PK BK"], ["MODEL_CODE", "varchar(8)"], ["PURCHASED", "date"]]],
  ["bikemodel", "FLEET", "FLEET.xlsx", "Sheets", "BIKE_MODEL", 9, [["MODEL_CODE", "varchar(8)", "PK BK"], ["MODEL_NAME", "nvarchar(40)"], ["TYPE", "varchar(10)"]]],
  // slice 53 (Help 3, D-G6, D-T2): the service team's two sheets, in FLEET's first import and the same in its re-import;
  // SERIAL_NO varchar(20) as Bike.serial_number, which Bike Repair.serial_number copies
  ["repair", "FLEET", "FLEET.xlsx", "Sheets", "REPAIR", 2140, [
    ["REPAIR_ID", "varchar(10)", "PK"], ["SERIAL_NO", "varchar(20)"], ["REPORTED_ON", "date"], ["REPAIRED_ON", "date"], ["BACK_IN_FLEET_ON", "date"], ["FAULT", "nvarchar(80)"], ["COST_EUR", "decimal(8,2)"],
  ]],
  ["visit", "FLEET", "FLEET.xlsx", "Sheets", "VISIT", 3650, [["VISIT_ID", "varchar(10)", "PK"], ["STATION_CD", "varchar(6)"], ["VISIT_DATE", "date"], ["VISIT_TYPE", "varchar(12)"]]],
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

/** City Mobility Report's rules (slice 51, C10, D-C11): as the mappings store them and C10 quotes them. */
export const REPORT_RULES = {
  rentals: "Count of RENTAL rows whose START_STATION_ID is the station and whose START_TS falls in the month.",
  revenue: "Sum of PRICE over RENTAL rows whose START_STATION_ID is the station and whose START_TS falls in the month.",
  docked: "Average of BIKES_DOCKED over the month's STATION_STATUS rows whose STATION_CD is the station's code.",
  rainy: "Count of the month's days with PRECIP_MM of 1 or more in DAILY_WEATHER, where DISTRICT is the station's DISTRICT.",
} as const;

/** The prototype's declared keys between source tables. */
const SOURCE_RELATIONSHIPS: [name: string, from: string, fromColumn: string, to: string, toColumn: string][] = [
  ["FK_RENTAL_CUSTOMER", "rental", "CUST_ID", "customer", "CUST_ID"],
  ["FK_RENTAL_START_STATION", "rental", "START_STATION_ID", "station", "STATION_ID"],
];

/** Slice 53 (D-H1): how Station Status and Maintenance Visit find their station's id from the code their sources hold. */
export const STATION_LOOKUP_RULE = "Look up STATION_ID in STATION by STATION_CD";

/**
 * The prototype's mappings: approved unless named; a rule makes a transformation; `more` are further inputs
 * ("table.COLUMN", slice 51), each column a rule reads.
 */
export const MAPPINGS: [table: string, column: string, entity: string, attribute: string, status?: MappingStatus, rule?: string, note?: string, more?: string[]][] = [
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
  // slice 51 (C8): REFERRED_BY into the self relationship's key
  ["customer", "REFERRED_BY", "customer", "referred_by"],
  // slice 51 (C9): Weather, each attribute a direct copy of its column (WIND_DIR stays not needed)
  ["daily_weather", "OBS_DATE", "weather", "obs_date"],
  ["daily_weather", "DISTRICT", "weather", "district"],
  ["daily_weather", "TEMP_MIN_C", "weather", "temp_min_c"],
  ["daily_weather", "TEMP_MAX_C", "weather", "temp_max_c"],
  ["daily_weather", "PRECIP_MM", "weather", "precip_mm"],
  ["daily_weather", "WIND_SPEED_KMH", "weather", "wind_speed_kmh"],
  // slice 51 (C10): the report's figures from source columns with rules, every column read an input; rainy_days in review
  ["rental", "START_STATION_ID", "report", "station_id"],
  ["station", "STATION_CD", "report", "station_code"],
  ["rental", "START_TS", "report", "month", "approved", "The first day of START_TS's month."],
  ["rental", "START_STATION_ID", "report", "rentals", "approved", REPORT_RULES.rentals, undefined, ["rental.START_TS"]],
  ["rental", "START_STATION_ID", "report", "revenue", "approved", REPORT_RULES.revenue, undefined, ["rental.START_TS", "rental.PRICE"]],
  ["station_status", "STATION_CD", "report", "avg_bikes_docked", "approved", REPORT_RULES.docked, undefined, ["station_status.TS", "station_status.BIKES_DOCKED"]],
  ["daily_weather", "OBS_DATE", "report", "rainy_days", "review", REPORT_RULES.rainy, "Reads the weather of the start station's district: the booking team has to confirm the join.", ["daily_weather.DISTRICT", "daily_weather.PRECIP_MM", "station.DISTRICT"]],
  // slice 52 (Help 2c, D-D1): Alex's first try at Station.geo_point, two Drafts with a type problem (numeric(9,6) into
  // geography), the Note on LAT's; at their own time (`MAPPING_AT`), after DOCK_FEED's import, before the sign-off
  ["station_status", "LAT", "station", "geo_point", "draft", undefined, "First try. LAT and LON are two halves of one point: merge them into one transformation once the dock feed's coordinate system is confirmed."],
  ["station_status", "LON", "station", "geo_point", "draft"],
  // slice 53 (Help 3, D-H1): the three entities chapter G's facts read, every column read; a station's id by its code
  ["station_status", "STATION_CD", "stationstatus", "station_id", "approved", STATION_LOOKUP_RULE, undefined, ["station.STATION_CD", "station.STATION_ID"]],
  ["station_status", "TS", "stationstatus", "observed_at"],
  ["station_status", "BIKES_DOCKED", "stationstatus", "bikes_docked"],
  ["station_status", "DOCKS_FREE", "stationstatus", "docks_free"],
  ["repair", "REPAIR_ID", "bikerepair", "repair_id"],
  ["repair", "SERIAL_NO", "bikerepair", "serial_number"],
  ["repair", "REPORTED_ON", "bikerepair", "reported_on"],
  ["repair", "REPAIRED_ON", "bikerepair", "repaired_on"],
  ["repair", "BACK_IN_FLEET_ON", "bikerepair", "back_in_fleet_on"],
  ["repair", "FAULT", "bikerepair", "fault"],
  ["repair", "COST_EUR", "bikerepair", "cost"],
  ["visit", "VISIT_ID", "visit", "visit_id"],
  ["visit", "STATION_CD", "visit", "station_id", "approved", STATION_LOOKUP_RULE, undefined, ["station.STATION_CD", "station.STATION_ID"]],
  ["visit", "VISIT_DATE", "visit", "visit_date"],
  ["visit", "VISIT_TYPE", "visit", "visit_type"],
];

/** Slice 52 (D-T1): mappings written at a time of their own, by their key ("{table}.{COLUMN}>{entity}.{attribute}"). */
const MAPPING_AT: Record<string, string> = {
  "station_status.LAT>station.geo_point": EXAMPLE_MODEL_AT.drafts,
  "station_status.LON>station.geo_point": EXAMPLE_MODEL_AT.drafts,
};

/**
 * The logical relationships: the first end 1..1, the second 0..n unless given; a role at the first end where the prototype
 * has one, at the second where given (slice 51).
 */
const RELATIONSHIPS: [key: string, from: string, to: string, label: string, fromRole: string | null, toRole?: string, ends?: { from: [0 | 1, "1" | "n"]; to: [0 | 1, "1" | "n"] }][] = [
  ["cust-rental", "customer", "rental", "rents", null],
  ["bike-rental", "bike", "rental", "is ridden in", null],
  ["start", "station", "rental", "starts", "Start station"],
  ["end", "station", "rental", "ends", "End station"],
  ["model-bike", "bikemodel", "bike", "classifies", null],
  // slice 51: a relationship to itself (C8; the right end 0..1, the top end 0..*), and the report's (C10)
  ["referral", "customer", "customer", "refers", "Referrer", "Referred customer", { from: [0, "1"], to: [0, "n"] }],
  ["station-report", "station", "report", "is reported in", null],
  // slice 53 (Help 3, D-G6)
  ["station-status", "station", "stationstatus", "reports on", null],
  ["bike-repair", "bike", "bikerepair", "is repaired in", null],
  ["station-visit", "station", "visit", "is visited in", null],
];

/** A description in its kind's template (slice 55, D-S4): the headings the example fills, each with its paragraph. */
type TemplateText = readonly (readonly [heading: string, text: string])[];

const REQUIREMENTS: { key: string; kind: RequirementKind; name: string; description: string | TemplateText; status: RequirementStatus; priority: RequirementPriority; owner: string; ref?: string; parent?: string; expression?: string; severity?: RequirementSeverity; links: string[] }[] = [
  { key: "BR-1", kind: "need", name: "Revenue per station per month", description: "Operations want revenue per start station per calendar month, to decide where to add bikes.", status: "agreed", priority: "must", owner: "Operations team", links: ["entity:rental"] },
  { key: "BR-2", kind: "data", parent: "BR-1", name: "Price, start station and start time for every rental", description: "Every rental has its price, its start station and its start time.", status: "agreed", priority: "must", owner: "Operations team", links: ["attribute:rental.price", "attribute:rental.start_station_id", "attribute:rental.start_time"] },
  { key: "BR-3", kind: "dq_rule", name: "Customer email has a valid format", description: "An email has one @ and a dot in the domain.", expression: "email LIKE '%_@_%._%'", severity: "warn", status: "agreed", priority: "should", owner: "Data steward", links: ["attribute:customer.email"] },
  // slice 55 (Help 4a, D-R1, D-S4): every kind, a breakdown with a gap, and a gap that came after it was built; their
  // descriptions in their kind's template headings, only the sections the example fills
  {
    key: "BR-4",
    kind: "business_rule",
    name: "Price is never negative",
    description: [
      ["The rule in words", "A rental's price is zero or more; a refund is a separate booking, never a negative price."],
      ["Source of the rule", "Finance's pricing policy"],
    ],
    expression: "price >= 0",
    status: "agreed",
    priority: "must",
    owner: "Finance",
    links: ["mapping:rental.PRICE>rental.price"],
  },
  {
    key: "BR-5",
    kind: "non_functional",
    name: "Personal data masked outside production",
    description: [
      ["Category", "Security"],
      ["Measurable requirement", "No test or development copy shows a customer's name, email or phone in clear text."],
      ["Reason or regulation", "GDPR, Article 32; internal policy SEC-12"],
    ],
    status: "draft",
    priority: "must",
    owner: "IT security",
    ref: "SEC-12",
    links: ["entity:customer"],
  },
  {
    key: "BR-6",
    kind: "need",
    name: "Monthly report to the city",
    description: [
      ["Context and problem", "The city's mobility office needs each station's monthly figures by the 10th of the next month."],
      ["Who needs it", "The city's mobility office; the operations team sends it"],
    ],
    status: "agreed",
    priority: "must",
    owner: "Operations team",
    ref: "CITY-2026-04",
    links: ["entity:report"],
  },
  {
    key: "BR-7",
    kind: "data",
    parent: "BR-6",
    name: "Monthly figures per station",
    description: [
      ["Data needed", "Rentals, revenue, average bikes docked and rainy days, per station and month"],
      ["Granularity", "One row per station per month"],
    ],
    status: "agreed",
    priority: "must",
    owner: "Operations team",
    links: ["attribute:report.rentals", "attribute:report.revenue", "attribute:report.avg_bikes_docked", "attribute:report.rainy_days"],
  },
  {
    key: "BR-8",
    kind: "data",
    name: "Bike age for the fleet report",
    description: [
      ["Data needed", "The day each bike was bought"],
      ["Freshness", "With each fleet import"],
    ],
    status: "implemented",
    priority: "should",
    owner: "Fleet team",
    links: ["attribute:bike.purchase_date"],
  },
];

/**
 * When a requirement was written and, for one Agreed or Implemented, when Sam set it (slice 55, D-T1): BR-1 to BR-3 as
 * before (written with the model, no second version); BR-4 and BR-8 with the model, set at `EXAMPLE_APPROVED_AT`; BR-5 a
 * Draft; BR-6 and BR-7 after the report they are about. All before the sign-off.
 */
const REQUIREMENT_AT: Record<string, { at: string; set?: string }> = {
  "BR-4": { at: AT, set: EXAMPLE_APPROVED_AT },
  "BR-5": { at: AT },
  "BR-6": { at: EXAMPLE_MODEL_AT.cityRequirements, set: EXAMPLE_MODEL_AT.cityRequirementsAgreed },
  "BR-7": { at: EXAMPLE_MODEL_AT.cityRequirements, set: EXAMPLE_MODEL_AT.cityRequirementsAgreed },
  "BR-8": { at: AT, set: EXAMPLE_APPROVED_AT },
};

const escapeText = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** A requirement's description as stored: one sentence as a plain pair, a template's sections as sanitized HTML (AD-17). */
const descriptionPair = (d: string | TemplateText) =>
  typeof d === "string" ? plainTextPair(d) : sanitizeRich(d.map(([h, t]) => `<h4>${escapeText(h)}</h4><p>${escapeText(t)}</p>`).join(""));

/** The projects (H5.7) with their canvases in tab order. */
const PROJECTS: [key: ExampleProject, name: string, description: string, canvases: ExampleCanvas[]][] = [
  ["a", "Learn: A Getting started", "The small core: the five core entities and the Rental star.", ["overview"]],
  ["b", "Learn: B Sources", "Four source systems, their imports and re-imports, and what is left to resolve.", ["sources", "reimport", "states", "relationships", "classifications", "notes", "dvreading"]],
  // slice 51 (D-C8): in the chapter's order, Help 1's Keys and Calculated slotted in
  ["c", "Learn: C The logical model", "Concepts, entities, attributes, keys, copies, aliases, relationships and conventions.", ["concepts", "entities", "attributes", "keys", "copy", "calc", "aliases", "lrels", "lroles", "self", "context", "informative"]],
  // slice 52 (D-E6): in the chapter's order, Help 1's three slotted in
  ["d", "Learn: D Mappings", "Direct copies, transformations, combined mappings, statuses, the type check, approvals and notes.", ["direct", "transform", "combined", "inputs", "statuses", "typecheck", "sentback", "mapnotes"]],
  // slice 55 (Help 4a, D-R4, D-T4): chapter E's six term topics, in the chapter's order; chapter I has no project
  ["e", "Learn: E Requirements", "Kinds of requirements, breaking a need down, links, coverage and its reasons, requirement cards and Focus.", ["reqkinds", "breakdown", "linking", "coverage", "reqcards", "reqfocus"]],
  // slice 56 (Help 4b, D-F4, D-T4): chapter F's term topics, in the chapter's order; the live canvas GDPR-3 (F4) is made
  // by the app's own command after the label (`addExampleLiveCanvas`) and takes its place after Topic: Labels
  ["f", "Learn: F Canvas", "Frames, notes, labels and live canvases, Focus and the layers, the Changes view, names or aliases, notation and the page outline.", ["frames", "canvasnotes", "labels", "layers", "changes", "names", "notation", "outline"]],
  // slice 53 (D-G1): in the chapter's order, Help 1's five slotted in
  ["g", "Learn: G InfoCube", "Five facts on the logical model: dimensions made and fed from it, lookups, the fact types, measures, history, roles, outriggers, a junk dimension, the unknown member and the bus matrix.", ["createdim", "dimmaps", "lookups", "fact", "measures", "calcmeasure", "scd", "roles", "unknown", "outriggers", "junk", "periodic", "accumulating", "factless", "aggregate"]],
];

/**
 * The canvases' names and InfoMapper's cards on them, in one row (H3.1), at the prototype's places: logical entities,
 * source tables and requirement cards. InfoCube's cards are in `addExampleStar`'s layout.
 */
export const EXAMPLE_CANVAS_LAYOUT: Record<ExampleCanvas, { name: string; entities?: Record<string, [number, number]>; tables?: Record<string, [number, number]>; requirements?: Record<string, [number, number]> }> = {
  // slice 52 (D-E5): two rows, Station under Rental (in one row its relationships to Rental passed through a card)
  overview: { name: "Overview: logical model", entities: { bikemodel: [40, 40], bike: [420, 40], rental: [800, 40], customer: [1180, 40], station: [800, 480] }, requirements: { "BR-3": [1180, 480] } },
  // slice 50: one card per table of the four systems, in two rows of four (`EXAMPLE_TWO_ROW_CANVASES`): BOOKING's four,
  // then FLEET's two, WEATHER's and DOCK_FEED's. Every term topic of chapter B has a canvas of its own (fix/help-2a-canvases,
  // Łukasz's option (a)), holding only what its topic is about: its figure is that canvas.
  sources: {
    name: "Topic: Source systems",
    // slice 52 (D-E5): RENTAL between the two tables its keys point to
    tables: { customer: [40, 40], rental: [420, 40], station: [800, 40], code: [1180, 40], bike: [40, 480], bikemodel: [420, 480], daily_weather: [800, 480], station_status: [1180, 480] },
  },
  reimport: { name: "Topic: Re-import", tables: { bike: [40, 40] }, entities: { bike: [420, 40] } },
  states: { name: "Topic: Column states", tables: { customer: [40, 40], bike: [420, 40], daily_weather: [800, 40] } },
  relationships: { name: "Topic: Source relationships", tables: { customer: [40, 40], rental: [420, 40], station: [420, 480] }, entities: { rental: [800, 40] } },
  classifications: { name: "Topic: Classifications", tables: { customer: [40, 40], station_status: [420, 40] } },
  notes: { name: "Topic: Notes", tables: { rental: [40, 40] } },
  dvreading: { name: "Topic: Data Vault reading", tables: { rental: [40, 40], bike: [420, 40], station_status: [800, 40] } },
  direct: { name: "Topic: Direct copy", entities: { customer: [440, 40] }, tables: { customer: [40, 40] } },
  transform: { name: "Topic: Transformation", entities: { rental: [420, 40] }, tables: { rental: [40, 40], code: [40, 480] } },
  inputs: { name: "Topic: Several inputs", entities: { customer: [40, 40] } },
  calc: { name: "Topic: Calculated attribute", entities: { rental: [440, 40] }, tables: { rental: [40, 40] } },
  keys: { name: "Topic: Keys and copies", entities: { bikemodel: [420, 40], bike: [800, 40], rental: [1180, 40] }, tables: { bikemodel: [40, 40] } },
  fact: { name: "Topic: Fact and grain", entities: { rental: [40, 40] } },
  measures: { name: "Topic: Measures", entities: { rental: [40, 40] } },
  scd: { name: "Topic: History (SCD)", entities: { customer: [40, 40] } },
  roles: { name: "Topic: Role-playing dimensions" },
  unknown: { name: "Topic: Unknown member", entities: { bike: [40, 40], bikemodel: [40, 480] } },
  // slice 51: chapter C's term topics, each a canvas of its own with what its walk-through selects (D-C5)
  concepts: { name: "Topic: Concepts", entities: { customer: [40, 40], rental: [420, 40], bike: [800, 40], bikemodel: [1180, 40], station: [420, 480] } },
  entities: { name: "Topic: Entities and stereotypes", entities: { customer: [40, 40], rental: [420, 40], bikemodel: [800, 40], weather: [1180, 40], report: [1560, 40] } },
  attributes: { name: "Topic: Attributes", entities: { customer: [40, 40], rental: [420, 40], station: [800, 40] } },
  copy: { name: "Topic: Copy and paste", entities: { station: [40, 40], report: [420, 40] } },
  aliases: { name: "Topic: Aliases", entities: { customer: [40, 40], rental: [420, 40], station: [800, 40] } },
  lrels: { name: "Topic: Relationships", entities: { bikemodel: [40, 40], bike: [420, 40], rental: [800, 40], customer: [1180, 40] } },
  lroles: { name: "Topic: Roles", entities: { station: [40, 40], rental: [420, 40] } },
  self: { name: "Topic: Self relationship", entities: { customer: [40, 40] } },
  context: { name: "Topic: Context entity", tables: { daily_weather: [40, 40] }, entities: { weather: [420, 40], station: [800, 40] } },
  // two rows (`EXAMPLE_TWO_ROW_CANVASES`): the report between RENTAL and Station, DAILY_WEATHER under RENTAL and
  // STATION_STATUS under the report (slice 52, D-E3: LAT's and LON's lines reach Station past the report)
  informative: { name: "Topic: Informative entity", tables: { rental: [40, 40], daily_weather: [40, 480], station_status: [420, 480] }, entities: { report: [420, 40], station: [800, 40] } },
  // slice 52: chapter D's term topics (Help 2c), each a canvas of its own (D-T2), in one row
  combined: { name: "Topic: Combined mapping", tables: { station_status: [40, 40] }, entities: { station: [420, 40] } },
  statuses: { name: "Topic: Statuses", tables: { customer: [40, 40], station_status: [1180, 40] }, entities: { customer: [420, 40], station: [800, 40] } },
  typecheck: { name: "Topic: Type check", tables: { station: [40, 40], station_status: [800, 40] }, entities: { station: [420, 40] } },
  sentback: { name: "Topic: Sent back to review", tables: { bike: [40, 40], rental: [1180, 40] }, entities: { bike: [420, 40], rental: [800, 40] } },
  // D-E4: without STATION, whose DISTRICT input's line would pass through a card; the panel lists all four inputs
  mapnotes: { name: "Topic: Mapping notes", tables: { daily_weather: [40, 40] }, entities: { report: [420, 40] } },
  // slice 53: chapter G's term topics (Help 3, D-T3); their InfoCube cards are in `EXAMPLE_STAR_LAYOUT`
  createdim: { name: "Topic: Create a dimension", entities: { station: [40, 40] } },
  dimmaps: { name: "Topic: Dimensional mappings", entities: { rental: [40, 40] } },
  lookups: { name: "Topic: Lookups", entities: { bike: [40, 40], bikemodel: [40, 480] } },
  calcmeasure: { name: "Topic: Calculated measure" },
  outriggers: { name: "Topic: Outriggers" },
  junk: { name: "Topic: Junk dimension" },
  periodic: { name: "Topic: Periodic snapshot", entities: { stationstatus: [40, 40] } },
  accumulating: { name: "Topic: Accumulating snapshot", entities: { bikerepair: [40, 40] } },
  factless: { name: "Topic: Factless fact", entities: { visit: [40, 40] } },
  aggregate: { name: "Topic: Aggregate fact" },
  // slice 55: chapter E's term topics (Help 4a, D-T4), each a canvas of its own; Fact Rental on Topic: Focus on a
  // requirement is in `EXAMPLE_STAR_LAYOUT`. Requirement cards' traces are lines too (the figure test)
  reqkinds: {
    name: "Topic: Requirement kinds",
    entities: { rental: [420, 40], customer: [1180, 40] },
    requirements: { "BR-1": [40, 480], "BR-2": [420, 480], "BR-4": [800, 480], "BR-3": [1180, 480], "BR-5": [1560, 480] },
  },
  breakdown: { name: "Topic: Breaking a need down", entities: { report: [420, 40] }, requirements: { "BR-6": [40, 40], "BR-7": [800, 40] } },
  linking: { name: "Topic: Linking", tables: { rental: [40, 40] }, entities: { rental: [420, 40] }, requirements: { "BR-2": [800, 40], "BR-4": [40, 480] } },
  coverage: { name: "Topic: Coverage", entities: { report: [420, 40], bike: [800, 40] }, requirements: { "BR-7": [40, 40], "BR-8": [1180, 40] } },
  reqcards: { name: "Topic: Requirement cards", entities: { rental: [420, 40] }, requirements: { "BR-1": [40, 40], "BR-2": [800, 40] } },
  reqfocus: { name: "Topic: Focus on a requirement", tables: { rental: [40, 40] }, entities: { rental: [420, 40] }, requirements: { "BR-2": [420, 480] } },
  // slice 56: chapter F's term topics (Help 4b, D-T4), each a canvas of its own; the frames are `EXAMPLE_FRAMES`, the notes
  // `EXAMPLE_NOTES` (`src/data/example/working-layer.ts`). Topic: Frames (D-F3, D-S6): Fleet around Bike Model and Bike,
  // BOOKING around BIKE (from FLEET, on purpose), CUSTOMER and RENTAL, Station free, Later collapsed around Station Status
  // and STATION_STATUS, so its block bundles their lines to Station
  frames: {
    name: "Topic: Frames",
    entities: { bikemodel: [40, 40], bike: [420, 40], station: [1940, 40], stationstatus: [2360, 40] },
    tables: { bike: [800, 40], customer: [1180, 40], rental: [1560, 40], station_status: [2740, 40] },
  },
  canvasnotes: { name: "Topic: Canvas notes", entities: { rental: [40, 40], station: [420, 40] } },
  labels: { name: "Topic: Labels", tables: { customer: [40, 40] }, entities: { customer: [420, 40], bike: [800, 40] } },
  layers: { name: "Topic: Focus and the layers", tables: { rental: [40, 40] }, entities: { rental: [420, 40], station: [800, 40], customer: [420, 480], bike: [800, 480] } },
  changes: { name: "Topic: Changes view", tables: { customer: [40, 40], station: [800, 40], bike: [1560, 40] }, entities: { customer: [420, 40], station: [1180, 40], bike: [1940, 40] } },
  // D-S3: aliases in both dimensions, Customer's card an exception showing its name (`EXAMPLE_NAME_EXCEPTIONS`)
  names: { name: "Topic: Names on a canvas", entities: { customer: [40, 40], rental: [420, 40], station: [800, 40] } },
  notation: { name: "Topic: Notation", entities: { customer: [40, 40], rental: [420, 40] } },
  outline: { name: "Topic: Page outline", entities: { bikemodel: [40, 40], bike: [420, 40] } },
};

/** The canvas that shows aliases (slice 51, C5): its entity and attribute names in that mode (D-64). */
export const EXAMPLE_ALIAS_CANVAS: ExampleCanvas = "aliases";
/** The canvases that show aliases in both dimensions (slice 51's, slice 56's Topic: Names on a canvas). */
export const EXAMPLE_ALIAS_CANVASES: readonly ExampleCanvas[] = [EXAMPLE_ALIAS_CANVAS, "names"];
/** A card that is an exception to its canvas's mode (slice 56, D-S3): Customer shows its name on Topic: Names on a canvas. */
export const EXAMPLE_NAME_EXCEPTIONS: readonly { canvas: ExampleCanvas; entity: string; entity_names: "name" }[] = [{ canvas: "names", entity: "customer", entity_names: "name" }];
/** The canvas with the page outline (slice 56, F9): A4, landscape, 7 pt (D-82), its cards inside page 1. */
export const EXAMPLE_OUTLINE: { canvas: ExampleCanvas; outline: { paper: "A4"; orientation: "landscape"; pt: 7 } } = { canvas: "outline", outline: { paper: "A4", orientation: "landscape", pt: 7 } };

/** The workspace's naming conventions (slice 51, C11, D-C9), in the example's own names. */
export const EXAMPLE_NAMING_CONVENTIONS = "- Entities: singular, Title Case (Bike Model)\n- Attributes: snake_case; units as a suffix (_km, _kmh, _min, _c, _mm)\n- Keys: _id; business keys: _number or _code";

/** A column's type in `TABLES` ("table.COLUMN"), read as an import reads it. */
function columnType(table: string, column: string) {
  const declared = TABLES.find((t) => t[0] === table)?.[6].find((c) => c[0] === column)?.[1];
  const parsed = declared && parseColumnLines(`${column} ${declared}`);
  if (!parsed || !parsed.ok) throw new Error(`Example: no column ${table}.${column}`);
  return parsed.columns[0]!;
}

/**
 * An attribute's type with its parameters (slice 51, D-T2): given by hand, else its original's for a copy, else what a
 * direct copy's column makes by the app's own rule (`logicalTypeOf`), else none.
 */
export function exampleType(entity: string, attr: string): AttributeType {
  const [, type] = ATTRIBUTES[entity]!.find(([name]) => name === attr)!;
  const none: AttributeType = { data_type: type, custom_type: null, type_length: null, type_precision: null, type_scale: null };
  const key = `${entity}.${attr}`;
  const given = TYPE_GIVEN[key];
  if (given) return { ...none, ...given };
  const copy = COPIES.find(([c]) => c === key);
  if (copy) {
    const [e, a] = copy[1].split(".") as [string, string];
    return exampleType(e, a);
  }
  const direct = MAPPINGS.find((m) => m[2] === entity && m[3] === attr && !m[5]);
  if (!direct) return none;
  const made = logicalTypeOf(columnType(direct[0], direct[1]));
  return made.data_type === type ? made : none;
}

/** The attribute at `index` of an entity in `ATTRIBUTES`, written by Alex at `at`. */
export function exampleAttribute(entity: string, index: number, at: string) {
  const [attr, , flags] = ATTRIBUTES[entity]![index]!;
  const definition = plainTextPair(ATTRIBUTE_DEFINITIONS[`${entity}.${attr}`]);
  return {
    ...std(`attribute:${entity}.${attr}`, ALEX, at),
    entity_id: exampleId(`entity:${entity}`),
    name: attr,
    alias: ATTRIBUTE_ALIASES[`${entity}.${attr}`] ?? null,
    sort_order: index,
    ...exampleType(entity, attr),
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
export function addExampleMapping(db: DevDb, [table, column, entity, attr, status = "approved", rule, note, more = []]: (typeof MAPPINGS)[number], at: string): void {
  const key = `mapping:${table}.${column}>${entity}.${attr}`;
  const text = plainTextPair(note);
  const approved = status === "approved";
  const approvedAt = APPROVED_AT[entity] ?? EXAMPLE_APPROVED_AT;
  db.mapping.push({
    ...std(key, ALEX, at),
    ...(approved ? { version: 2, updated_at: approvedAt, updated_by: SAM } : {}),
    attribute_id: exampleId(`attribute:${entity}.${attr}`),
    kind: rule ? "transform" : "direct",
    rule_expression: rule ?? null,
    status,
    note_html: text.html,
    note_text: text.text,
    approved_by: approved ? SAM : null,
    approved_at: approved ? approvedAt : null,
    review_reason: null,
  });
  [`${table}.${column}`, ...more].forEach((input, i) =>
    db.mapping_input.push({ ...std(`${key}#${i}`, ALEX, at), mapping_id: exampleId(key), source_column_id: exampleId(`column:${input}`), sort_order: i }),
  );
}

/**
 * The exceptions to H3.1's single row, each with its reason. The rule since slice 52 (Łukasz, 11 December 2026, D-E5):
 * one row, unless a line would pass through a card; then two rows (Topic: Source systems, since slice 50, for its
 * figure's size). The help's tests read it, so no other canvas may leave its row, and no line may pass through a card.
 */
export const EXAMPLE_TWO_ROW_CANVASES: Readonly<Partial<Record<ExampleCanvas, string>>> = {
  sources: "eight tables of four systems: in one row the help's figure is too small to read, so two rows of four, one system's tables together where they fit",
  // Łukasz, 11 December 2026 (slice 51, step 2): no line may pass through a card
  informative: "the report is linked to four cards (RENTAL, STATION_STATUS, DAILY_WEATHER and Station) and a row gives it only two neighbours, so its other lines would pass through cards: RENTAL, the report and Station in the first row, DAILY_WEATHER under RENTAL and STATION_STATUS under the report, so the lines from LAT and LON reach Station past the report (slice 52)",
  // slice 52 (D-E5): Rental, RENTAL, Fact Rental and Dim Bike each have three neighbours, which one row cannot give
  overview: "Rental is related to Bike, Customer and Station: Bike Model, Bike, Rental and Customer in the first row, Station under Rental and BR-3 under Customer",
  relationships: "RENTAL's keys point to CUSTOMER and STATION and it feeds Rental: CUSTOMER, RENTAL and Rental in the first row, STATION under RENTAL",
  concepts: "Rental is related to Customer, Bike and Station: Customer, Rental, Bike and Bike Model in the first row, Station under Rental",
  transform: "Rental.status reads RENTAL and CODE, and CODE beside RENTAL put its lines through a card: RENTAL and Rental in the first row, CODE under RENTAL",
  fact: "Fact Rental is fed from Rental and related to Dim Customer and Dim Bike: Rental, Fact Rental and Dim Customer in the first row, Dim Bike under Dim Customer",
  unknown: "Dim Bike is fed from Bike and Bike Model and related to Fact Rental: Bike, Dim Bike and Fact Rental in the first row, Bike Model under Bike",
  // slice 53 (Help 3, D-T3): chapter G's canvases whose cards are all joined, or a fact with three neighbours
  lookups: "Bike Model, Bike and Dim Bike are each joined to the other two (the relationship, the lookups, the serial number's feed): Bike and Dim Bike in the first row, Bike Model under Bike",
  periodic: "Fact Station Availability is fed from Station Status and related to Dim Station and Dim Date: Station Status, the fact and Dim Station in the first row, Dim Date under the fact",
  accumulating: "Fact Bike Repair is fed from Bike Repair and related to Dim Bike and Dim Date (three roles): Bike Repair, the fact and Dim Bike in the first row, Dim Date under the fact",
  factless: "Fact Maintenance Visit is fed from Maintenance Visit and related to Dim Station and Dim Date: Maintenance Visit, the fact and Dim Station in the first row, Dim Date under the fact",
  aggregate: "Dim Station and Dim Date are related to both facts: Dim Station, Fact Rental and Dim Date in the first row, Fact Rental Monthly under Fact Rental",
  // slice 55 (Help 4a, D-T4): a requirement card's trace is a line too
  reqkinds: "five requirement cards trace to Rental and Customer, which one row cannot give without traces through cards: Rental and Customer in the first row, the five cards under them",
  linking: "BR-4's trace ends at the line of RENTAL.PRICE → Rental.price, between RENTAL and Rental: RENTAL, Rental and BR-2 in the first row, BR-4 under RENTAL",
  reqfocus: "Rental has three neighbours (RENTAL, Fact Rental and BR-2's card): RENTAL, Rental and Fact Rental in the first row, BR-2 under Rental",
  // slice 56 (Help 4b, D-T4)
  layers: "Rental has four neighbours (RENTAL, Station, Customer and Bike), which one row cannot give: in one row the figure engine draws at least 2 lines through cards (all 120 orders tried, slice 56 step 3); RENTAL, Rental and Station in the first row, Customer under Rental and Bike under Station",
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
    naming_conventions: EXAMPLE_NAMING_CONVENTIONS,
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
  // slice 63 (AC-8): the preset «Data warehouse», which matches the conventions' text; InfoCube's two kinds are its part
  for (const r of CORE_DATA_WAREHOUSE) db.naming_rule.push({ ...std(`naming-rule:${r.kind}`), ...r });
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
    const at = ENTITY_AT[key] ?? AT;
    db.entity.push({ ...std(`entity:${key}`, ALEX, at), concept_id: id(`concept:${concept}`), name, alias: ENTITY_ALIASES[key] ?? null, model_level: "logical", stereotype, definition_html: text.html, definition_text: text.text });
    ATTRIBUTES[key]!.forEach((_, i) => {
      // Customer.phone came after the sign-off (`addExampleLaterChanges`)
      if (`attribute:${key}.${ATTRIBUTES[key]![i]![0]}` !== ADDED_AFTER_SIGN_OFF.attribute) db.attribute.push(exampleAttribute(key, i, at));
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
  for (const m of MAPPINGS) addExampleMapping(db, m, MAPPING_AT[`${m[0]}.${m[1]}>${m[2]}.${m[3]}`] ?? ENTITY_AT[m[2]] ?? AT);

  // each system's first import, its counts the engine's (slice 50, Q1): after the tables it brought
  for (const [system, channel, label, at] of FIRST_IMPORTS) addFirstImport(db, { systemId: id(`system:${system}`), channel, label, at, by: ALEX });

  for (const [key, from, to, label, fromRole, toRole, ends] of RELATIONSHIPS) {
    db.relationship.push({
      ...std(`relationship:${key}`, ALEX, ENTITY_AT[to] ?? AT),
      from_entity_id: id(`entity:${from}`),
      to_entity_id: id(`entity:${to}`),
      label,
      from_min: ends?.from[0] ?? 1,
      from_max: ends?.from[1] ?? "1",
      to_min: ends?.to[0] ?? 0,
      to_max: ends?.to[1] ?? "n",
      description: null,
      from_role: fromRole,
      to_role: toRole ?? null,
    });
  }

  for (const r of REQUIREMENTS) {
    const text = descriptionPair(r.description);
    const when = REQUIREMENT_AT[r.key];
    const at = when?.at ?? AT;
    db.requirement.push({
      ...std(`requirement:${r.key}`, ALEX, at),
      // an Agreed or Implemented one of slice 55 set by Sam (D-T1), as the approved mappings are
      ...(when?.set ? { version: 2, updated_at: when.set, updated_by: SAM } : {}),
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
      external_ref: r.ref ?? null,
      parent_id: r.parent ? id(`requirement:${r.parent}`) : null,
    });
    for (const link of r.links) {
      const [kind, target] = [link.slice(0, link.indexOf(":")), link.slice(link.indexOf(":") + 1)];
      db.requirement_link.push({
        ...std(`requirement-link:${r.key}>${link}`, ALEX, at),
        requirement_id: id(`requirement:${r.key}`),
        entity_id: kind === "entity" ? id(`entity:${target}`) : null,
        attribute_id: kind === "attribute" ? id(`attribute:${target}`) : null,
        // slice 55 (D-T1): a mapping by its key (`mapping:{table}.{COLUMN}>{entity}.{attribute}`)
        mapping_id: kind === "mapping" ? id(link) : null,
        source_table_id: null,
        source_column_id: null,
      });
    }
  }

  for (const [key, name, description, canvases] of PROJECTS) {
    db.project.push({ ...std(`project:${key}`), id: EXAMPLE_IDS.project(key), name, description });
    canvases.forEach((canvas, i) => {
      if (!db.canvas.some((c) => c.id === EXAMPLE_IDS.canvas(canvas))) {
        const names = EXAMPLE_ALIAS_CANVASES.includes(canvas) ? "alias" : null;
        const look = canvas === EXAMPLE_OUTLINE.canvas ? { ...DEFAULT_CANVAS_LOOK, pageOutline: EXAMPLE_OUTLINE.outline } : { ...DEFAULT_CANVAS_LOOK };
        db.canvas.push({ ...std(`canvas:${canvas}`), id: EXAMPLE_IDS.canvas(canvas), name: EXAMPLE_CANVAS_LAYOUT[canvas].name, live_label_id: null, look, entity_names: names, attribute_names: names });
      }
      db.project_canvas.push({ project_id: EXAMPLE_IDS.project(key), canvas_id: EXAMPLE_IDS.canvas(canvas), workspace_id: WS, sort_order: i, added_at: AT, added_by: ALEX });
    });
  }
  for (const [canvas, layout] of Object.entries(EXAMPLE_CANVAS_LAYOUT) as [ExampleCanvas, (typeof EXAMPLE_CANVAS_LAYOUT)[ExampleCanvas]][]) {
    for (const [key, xy] of Object.entries(layout.entities ?? {})) db.canvas_item.push(exampleCard(canvas, `entity:${key}`, { entity_id: id(`entity:${key}`), source_table_id: null, requirement_id: null }, xy));
    for (const [key, xy] of Object.entries(layout.tables ?? {})) db.canvas_item.push(exampleCard(canvas, `table:${key}`, { entity_id: null, source_table_id: id(`table:${key}`), requirement_id: null }, xy));
    for (const [key, xy] of Object.entries(layout.requirements ?? {})) db.canvas_item.push(exampleCard(canvas, `requirement:${key}`, { entity_id: null, source_table_id: null, requirement_id: id(`requirement:${key}`) }, xy));
  }
  // slice 56 (D-S3): a card's exception to its canvas's names
  for (const x of EXAMPLE_NAME_EXCEPTIONS) {
    const card = db.canvas_item.find((i) => i.id === id(`card:${x.canvas}:entity:${x.entity}`));
    if (!card) throw new Error(`Example: no card ${x.entity} on ${x.canvas}`);
    card.entity_names = x.entity_names;
  }
}
