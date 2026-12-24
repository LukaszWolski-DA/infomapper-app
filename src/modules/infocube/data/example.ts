// The help's example, InfoCube's part (slice 48, step 2a; prototype 13b's `bikeModel()`, "InfoCube: Fact Rental and its
// dimensions"): Fact Rental (a transaction, one row per rental) with Dim Customer (SCD 2), Dim Bike (SCD 1, two lookups
// through Bike Model → Bike, its unknown member's values), Dim Station (SCD 1, two roles) and Dim Date (SCD 0, two roles;
// since slice 53 its unknown member on and an outrigger of Dim Customer); since slice 53 (Help 3, chapter G) Fact Station
// Availability (periodic), Fact Bike Repair (accumulating), Fact Maintenance Visit (factless), Fact Rental Monthly (an
// aggregate of Fact Rental) and Dim Rental Flags (junk); the measures, each relationship's key, the dimensional mappings (written by Alex Modeller, approved
// by Sam Reviewer), the dimensional cards on the topic canvases, the example's InfoCube licence and InfoCube on (H5.6).
// Run after `addExampleModel` (`src/data/example/seed.ts`) by `buildExampleDb` (`src/compose/example-seed.ts`).

import { EXAMPLE_APPROVED_AT, EXAMPLE_AT, EXAMPLE_IDS, EXAMPLE_MODEL_AT, EXAMPLE_PEOPLE, exampleId, type ExampleCanvas } from "@/data/example/ids";
import { exampleCard } from "@/data/example/seed";
import type { DevDb } from "@/data/local/schema";
import type { LogicalType } from "@/domain/types";
import { typeColumns, type Additivity, type CubeMappingKind, type CubeRole, type FactType, type History } from "../domain/types";
import type { InfoCubeDb } from "./tables";
import { CUBE_DATA_WAREHOUSE } from "../domain/naming";

const AT = EXAMPLE_AT;
const ALEX = EXAMPLE_PEOPLE.alex.id;
const SAM = EXAMPLE_PEOPLE.sam.id;
const WS = EXAMPLE_IDS.workspace;
const id = (key: string) => exampleId(`infocube:${key}`);
/** A row of the logical model (InfoMapper's part). */
const logical = exampleId;

const std = (key: string, at: string = AT) => ({ id: id(key), workspace_id: WS, version: 1, created_at: at, created_by: ALEX, updated_at: at, updated_by: ALEX, deleted_at: null });

/**
 * Slice 53 (D-T1): when a fact or dimension and its rows were written and approved, by its key: at `EXAMPLE_AT` and
 * `EXAMPLE_APPROVED_AT`, but Fact Station Availability, written after Station Status (after DOCK_FEED's import).
 */
const STAR_AT: Record<string, { at: string; approved: string }> = { avail: { at: EXAMPLE_MODEL_AT.availability, approved: EXAMPLE_MODEL_AT.availabilityApproved } };
const atOf = (key: string) => STAR_AT[key]?.at ?? AT;
const approvedOf = (key: string) => STAR_AT[key]?.approved ?? EXAMPLE_APPROVED_AT;
/** The star's key of a row's "{key}.{attribute}". */
const starOf = (path: string) => path.slice(0, path.indexOf("."));

const STAR: [key: string, concept: string, name: string, role: CubeRole, definition: string, grain: string | null, history: History | null, factType: FactType | null, unknownMember: boolean | null][] = [
  ["rental", "rent", "Fact Rental", "fact", "One row per rental.", "One row per rental", null, "transaction", null],
  ["customer", "cust", "Dim Customer", "dimension", "The customer as reports see it, with its history.", null, "history", null, true],
  ["bike", "fleet", "Dim Bike", "dimension", "Each bike with its model's name and type.", null, "overwrite", null, true],
  ["station", "place", "Dim Station", "dimension", "Stations; used by four facts, by Fact Rental twice, as start and as end.", null, "overwrite", null, true],
  // slice 53 (D-G4, D-H3): its unknown member on, for an open repair's dates
  ["date", "rent", "Dim Date", "dimension", "Generated calendar, one row per day; used by every fact, and as an outrigger of Dim Customer.", null, "keep", null, true],
  // slice 53 (Help 3, chapter G; D-H6): the other fact types, a junk dimension; each fed from the logical model
  ["avail", "place", "Fact Station Availability", "fact", "How full each station was, hour by hour, as the dock feed reported it.", "One row per station and hour, as the dock feed reported it", null, "periodic", null],
  ["repair", "fleet", "Fact Bike Repair", "fact", "Each repair of a bike, from the report of the fault until the bike is back in the fleet.", "One row per repair, updated as the bike is repaired and back in the fleet", null, "accumulating", null],
  ["mvisit", "place", "Fact Maintenance Visit", "fact", "That the service team visited a station: no amounts, counting its rows is its measure.", "One row per visit of the service team to a station", null, "transaction", null],
  ["monthly", "rent", "Fact Rental Monthly", "fact", "Rentals and revenue per start station and month, summarised from Fact Rental.", "One row per start station and month", null, "transaction", null],
  ["flags", "rent", "Dim Rental Flags", "dimension", "A rental's status, whether it ended where it began and how long it was, every combination once.", null, "keep", null, true],
];

/** Slice 53: the types' other settings (D-G1's topics): a factless fact, an aggregate's base, a junk dimension. */
const STAR_TYPES: Record<string, { factless?: true; base?: string; junk?: true }> = { mvisit: { factless: true }, monthly: { base: "rental" }, flags: { junk: true } };

const ATTRIBUTES: Record<string, [name: string, type: LogicalType, flag?: "PK" | "FK" | "BK"][]> = {
  // slice 53: rental_flags_key (D-G3), the junk dimension's key
  rental: [["start_date_key", "integer", "FK"], ["end_date_key", "integer", "FK"], ["start_station_key", "integer", "FK"], ["end_station_key", "integer", "FK"], ["customer_key", "integer", "FK"], ["bike_key", "integer", "FK"], ["rental_flags_key", "integer", "FK"], ["rental_number", "string"], ["price", "decimal"], ["duration_min", "integer"], ["distance_km", "decimal"], ["price_per_km", "decimal"]],
  // slice 53: account_opened_date_key, the outrigger's key (D-G2)
  customer: [["customer_key", "integer", "PK"], ["customer_number", "string", "BK"], ["full_name", "string"], ["home_district", "string"], ["account_opened_date_key", "integer", "FK"]],
  bike: [["bike_key", "integer", "PK"], ["serial_number", "string", "BK"], ["model_name", "string"], ["bike_type", "string"]],
  station: [["station_key", "integer", "PK"], ["station_code", "string", "BK"], ["station_name", "string"], ["district", "string"]],
  // slice 53 (D-H3): date_label, «Not yet» in the unknown member
  date: [["date_key", "integer", "PK"], ["calendar_date", "date", "BK"], ["year", "integer"], ["month", "integer"], ["date_label", "string"]],
  avail: [["station_key", "integer", "FK"], ["snapshot_date_key", "integer", "FK"], ["hour_of_day", "integer"], ["bikes_docked", "integer"], ["docks_free", "integer"]],
  repair: [["bike_key", "integer", "FK"], ["reported_date_key", "integer", "FK"], ["repaired_date_key", "integer", "FK"], ["back_date_key", "integer", "FK"], ["repair_number", "string"], ["cost_eur", "decimal"], ["days_to_repair", "integer"], ["days_out_of_fleet", "integer"]],
  mvisit: [["station_key", "integer", "FK"], ["visit_date_key", "integer", "FK"], ["visit_number", "string"], ["visit_type", "string"]],
  monthly: [["start_station_key", "integer", "FK"], ["month_key", "integer", "FK"], ["rentals", "integer"], ["revenue", "decimal"], ["ride_minutes", "integer"], ["avg_price", "decimal"]],
  flags: [["rental_flags_key", "integer", "PK"], ["status", "string"], ["round_trip", "boolean"], ["ride_length", "string"]],
};

/** A calculated attribute of the fact (slice 18): price_per_km from price and distance_km. */
const CALCULATIONS: [attribute: string, rule: string, inputs: string[]][] = [
  ["rental.price_per_km", "price / NULLIF(distance_km, 0)", ["rental.price", "rental.distance_km"]],
  // slice 53 (G4): the month's average price from its sums
  ["monthly.avg_price", "revenue / NULLIF(rentals, 0)", ["monthly.revenue", "monthly.rentals"]],
];

/**
 * Each dimension's relationships to a fact (the dimension the 1..1 end, its role at its own end) and the fact's key
 * ("{fact}.{attribute}"); Fact Rental's first, in the prototype's order.
 */
const RELATIONSHIPS: [key: string, dimension: string, fact: string, label: string, role: string | null, factKey: string][] = [
  ["dcust", "customer", "rental", "describes", null, "customer_key"],
  ["dbike", "bike", "rental", "describes", null, "bike_key"],
  ["dstart", "station", "rental", "starts", "Start station", "start_station_key"],
  ["dend", "station", "rental", "ends", "End station", "end_station_key"],
  ["ddstart", "date", "rental", "dates", "Start date", "start_date_key"],
  ["ddend", "date", "rental", "dates", "End date", "end_date_key"],
  // slice 53: the junk dimension (G6), then the new facts' dimensions with their roles (G7 to G10)
  ["dflags", "flags", "rental", "describes", null, "rental_flags_key"],
  ["astation", "station", "avail", "is measured in", null, "station_key"],
  ["adate", "date", "avail", "dates", "Snapshot date", "snapshot_date_key"],
  ["rbike", "bike", "repair", "is repaired in", null, "bike_key"],
  ["rreported", "date", "repair", "dates", "Reported", "reported_date_key"],
  ["rrepaired", "date", "repair", "dates", "Repaired", "repaired_date_key"],
  ["rback", "date", "repair", "dates", "Back in fleet", "back_date_key"],
  ["vstation", "station", "mvisit", "is visited in", null, "station_key"],
  ["vdate", "date", "mvisit", "dates", "Visit date", "visit_date_key"],
  ["mstation", "station", "monthly", "starts", "Start station", "start_station_key"],
  ["mdate", "date", "monthly", "dates", "Month", "month_key"],
];

/**
 * Slice 53 (G5, D-G2, D-H11): the outrigger, a relationship between two dimensions: Dim Date on the "one" end, its role
 * «Account opened», carried by Dim Customer's account_opened_date_key (a foreign key; no key link, which is a fact's).
 */
const OUTRIGGER = { key: "outrigger", one: "date", many: "customer", label: "opened on", role: "Account opened" } as const;

/** The facts' measures ("{fact}.{attribute}"); a semi-additive one with what it is not additive across. */
const MEASURES: [attribute: string, additivity: Additivity, semiNote?: string][] = [
  ["rental.price", "additive"],
  ["rental.duration_min", "additive"],
  ["rental.distance_km", "additive"],
  ["rental.price_per_km", "non"],
  // slice 53 (G4, G7, G8, G10); Fact Maintenance Visit has none (factless, G9)
  ["avail.bikes_docked", "semi", "Date"],
  ["avail.docks_free", "semi", "Date"],
  ["repair.cost_eur", "additive"],
  ["repair.days_to_repair", "additive"],
  ["repair.days_out_of_fleet", "additive"],
  ["monthly.rentals", "additive"],
  ["monthly.revenue", "additive"],
  ["monthly.ride_minutes", "additive"],
  ["monthly.avg_price", "non"],
];

/** The unknown members' typed values (slice 22); the other attributes take their defaults. */
const UNKNOWN_VALUES: [attribute: string, value: string][] = [
  ["bike.bike_key", "-1"],
  ["bike.serial_number", "Unknown"],
  ["bike.model_name", "Unknown model"],
  // slice 53 (D-G4, D-H3): an open repair's dates point to it
  ["date.date_key", "-1"],
  ["date.date_label", "Not yet"],
];

/**
 * The prototype's dimensional mappings: the target "{star key}.{attribute}", the inputs as logical "{entity}.{attribute}",
 * all approved. A lookup reads through the logical relationship named, with its "When no match" value.
 */
const MAPPINGS: [target: string, inputs: string[], kind: CubeMappingKind, rule: string | null, lookup?: { via: string; unknown: string }][] = [
  ["customer.customer_number", ["customer.customer_number"], "direct", null],
  ["customer.full_name", ["customer.first_name", "customer.last_name"], "transform", "first_name + ' ' + last_name"],
  ["customer.home_district", ["customer.home_district"], "direct", null],
  ["bike.serial_number", ["bike.serial_number"], "direct", null],
  ["bike.model_name", ["bikemodel.model_name"], "lookup", null, { via: "model-bike", unknown: "Unknown model" }],
  ["bike.bike_type", ["bikemodel.bike_type"], "lookup", null, { via: "model-bike", unknown: "Unknown" }],
  ["station.station_code", ["station.station_code"], "direct", null],
  ["station.station_name", ["station.station_name"], "direct", null],
  ["station.district", ["station.district"], "direct", null],
  ["rental.rental_number", ["rental.rental_number"], "direct", null],
  ["rental.price", ["rental.price"], "direct", null],
  ["rental.duration_min", ["rental.duration_min"], "direct", null],
  ["rental.distance_km", ["rental.distance_km"], "direct", null],
  ["rental.start_date_key", ["rental.start_time"], "transform", "CONVERT(int, FORMAT(start_time, 'yyyyMMdd'))"],
  ["rental.end_date_key", ["rental.end_time"], "transform", "CONVERT(int, FORMAT(end_time, 'yyyyMMdd'))"],
  ["rental.customer_key", ["rental.customer_id"], "transform", "Look up customer_key in Dim Customer by customer_id, the version valid at start_time"],
  ["rental.bike_key", ["rental.serial_number"], "transform", "Look up bike_key in Dim Bike by serial_number; -1 when not found"],
  ["rental.start_station_key", ["rental.start_station_id"], "transform", "Look up station_key in Dim Station by start_station_id"],
  ["rental.end_station_key", ["rental.end_station_id"], "transform", "Look up station_key in Dim Station by end_station_id"],
  // slice 53 (Help 3, chapter G): the junk dimension (G6, D-H2: status reads Rental.status, in review since 9 December)
  ["flags.status", ["rental.status"], "direct", null],
  ["flags.round_trip", ["rental.start_station_id", "rental.end_station_id"], "transform", "start_station_id = end_station_id"],
  ["flags.ride_length", ["rental.duration_min"], "transform", "'short' under 15 minutes, 'medium' to 60, 'long' above"],
  ["rental.rental_flags_key", ["rental.status", "rental.start_station_id", "rental.end_station_id", "rental.duration_min"], "transform", "Look up rental_flags_key in Dim Rental Flags by status, round trip and ride length"],
  // the outrigger's key (G5)
  ["customer.account_opened_date_key", ["customer.created_at"], "transform", "CONVERT(int, FORMAT(created_at, 'yyyyMMdd'))"],
  // the periodic snapshot (G7)
  ["avail.station_key", ["stationstatus.station_id"], "transform", "Look up station_key in Dim Station by station_id"],
  ["avail.snapshot_date_key", ["stationstatus.observed_at"], "transform", "CONVERT(int, FORMAT(observed_at, 'yyyyMMdd'))"],
  ["avail.hour_of_day", ["stationstatus.observed_at"], "transform", "DATEPART(hour, observed_at)"],
  ["avail.bikes_docked", ["stationstatus.bikes_docked"], "direct", null],
  ["avail.docks_free", ["stationstatus.docks_free"], "direct", null],
  // the accumulating snapshot (G8): an open repair's dates point to Dim Date's unknown member
  ["repair.bike_key", ["bikerepair.serial_number"], "transform", "Look up bike_key in Dim Bike by serial_number; -1 when not found"],
  ["repair.reported_date_key", ["bikerepair.reported_on"], "transform", "CONVERT(int, FORMAT(reported_on, 'yyyyMMdd'))"],
  ["repair.repaired_date_key", ["bikerepair.repaired_on"], "transform", "CONVERT(int, FORMAT(repaired_on, 'yyyyMMdd')); -1 while the repair is open"],
  ["repair.back_date_key", ["bikerepair.back_in_fleet_on"], "transform", "CONVERT(int, FORMAT(back_in_fleet_on, 'yyyyMMdd')); -1 until the bike is back in the fleet"],
  ["repair.repair_number", ["bikerepair.repair_id"], "direct", null],
  ["repair.cost_eur", ["bikerepair.cost"], "direct", null],
  ["repair.days_to_repair", ["bikerepair.reported_on", "bikerepair.repaired_on"], "transform", "DATEDIFF(day, reported_on, repaired_on)"],
  ["repair.days_out_of_fleet", ["bikerepair.reported_on", "bikerepair.back_in_fleet_on"], "transform", "DATEDIFF(day, reported_on, back_in_fleet_on)"],
  // the factless fact (G9)
  ["mvisit.station_key", ["visit.station_id"], "transform", "Look up station_key in Dim Station by station_id"],
  ["mvisit.visit_date_key", ["visit.visit_date"], "transform", "CONVERT(int, FORMAT(visit_date, 'yyyyMMdd'))"],
  ["mvisit.visit_number", ["visit.visit_id"], "direct", null],
  ["mvisit.visit_type", ["visit.visit_type"], "direct", null],
  // the aggregate (G10): its month points to Dim Date's first day of the month
  ["monthly.start_station_key", ["rental.start_station_id"], "transform", "Look up station_key in Dim Station by start_station_id"],
  ["monthly.month_key", ["rental.start_time"], "transform", "CONVERT(int, FORMAT(DATEFROMPARTS(YEAR(start_time), MONTH(start_time), 1), 'yyyyMMdd'))"],
  ["monthly.rentals", ["rental.rental_id", "rental.start_time", "rental.start_station_id"], "transform", "Count of the month's rentals that started at the station"],
  ["monthly.revenue", ["rental.price", "rental.start_time", "rental.start_station_id"], "transform", "Sum of price over the month's rentals that started at the station"],
  ["monthly.ride_minutes", ["rental.duration_min", "rental.start_time", "rental.start_station_id"], "transform", "Sum of duration_min over the month's rentals that started at the station"],
];

/**
 * The star's cards on the topic canvases, in one row (H3.1), at the prototype's places; Topic: Fact and grain and Topic:
 * Unknown member in two rows since slice 52 (D-E5, `EXAMPLE_TWO_ROW_CANVASES`: no line through a card).
 */
export const EXAMPLE_STAR_LAYOUT: Partial<Record<ExampleCanvas, Record<string, [number, number]>>> = {
  inputs: { customer: [440, 40] },
  calc: { rental: [840, 40] },
  fact: { rental: [420, 40], customer: [800, 40], bike: [800, 480] },
  measures: { rental: [440, 40] },
  scd: { customer: [440, 40], rental: [840, 40] },
  roles: { station: [40, 40], rental: [420, 40], date: [800, 40] },
  unknown: { bike: [420, 40], rental: [800, 40] },
  // slice 53 (Help 3, D-T3): chapter G's term topics; Topic: Lookups, Periodic, Accumulating, Factless and Aggregate in two
  // rows (`EXAMPLE_TWO_ROW_CANVASES`)
  createdim: { station: [420, 40] },
  dimmaps: { rental: [420, 40] },
  lookups: { bike: [420, 40] },
  calcmeasure: { monthly: [40, 40] },
  outriggers: { customer: [40, 40], date: [420, 40] },
  junk: { flags: [40, 40], rental: [420, 40] },
  periodic: { avail: [420, 40], station: [800, 40], date: [420, 480] },
  accumulating: { repair: [420, 40], bike: [800, 40], date: [420, 480] },
  factless: { mvisit: [420, 40], station: [800, 40], date: [420, 480] },
  aggregate: { station: [40, 40], rental: [420, 40], date: [800, 40], monthly: [420, 480] },
  // slice 55 (Help 4a, D-S1): Fact Rental beside Rental on Topic: Focus on a requirement, to show it fades
  reqfocus: { rental: [800, 40] },
};

/** Adds InfoCube's part of the example to the file `addExampleModel` filled. */
export function addExampleStar(db: DevDb & Partial<InfoCubeDb>): void {
  // slice 63 (AC-8): the preset's facts and dimensions, beside InfoMapper's four kinds (`addExampleModel`)
  for (const r of CUBE_DATA_WAREHOUSE) db.naming_rule.push({ ...std(`naming-rule:${r.kind}`), ...r });
  const cubeEntities = (db.cube_entity ??= []);
  const cubeMeasures = (db.cube_measure ??= []);
  const cubeKeys = (db.cube_key ??= []);
  const cubeMappings = (db.cube_mapping ??= []);
  const cubeMappingInputs = (db.cube_mapping_input ??= []);
  const cubeAttributes = (db.cube_attribute ??= []);

  for (const [key, concept, name, role, definition, grain, history, factType, unknownMember] of STAR) {
    const at = atOf(key);
    db.entity.push({ ...std(`entity:${key}`, at), concept_id: logical(`concept:${concept}`), name, alias: null, model_level: "dimensional", stereotype: "object", definition_html: `<p>${definition}</p>`, definition_text: definition });
    ATTRIBUTES[key]!.forEach(([attr, type, flag], i) => {
      db.attribute.push({
        ...std(`attribute:${key}.${attr}`, at),
        entity_id: id(`entity:${key}`),
        name: attr,
        alias: null,
        sort_order: i,
        data_type: type,
        custom_type: null,
        type_length: null,
        type_precision: null,
        type_scale: null,
        is_primary_key: flag === "PK",
        is_foreign_key: flag === "FK",
        // slice 66: a dimension's business key
        is_business_key: flag === "BK",
        is_pii: false,
        is_nullable: flag !== "PK" && flag !== "FK",
        definition_html: null,
        definition_text: null,
        copied_from_attribute_id: null,
        is_calculated: false,
        calc_rule: null,
      });
    });
    const types = typeColumns(role, history ?? undefined);
    const more = STAR_TYPES[key];
    cubeEntities.push({
      ...std(`cube-entity:${key}`, at),
      entity_id: id(`entity:${key}`),
      role,
      grain,
      ...types,
      ...(factType ? { fact_type: factType } : {}),
      ...(unknownMember !== null ? { has_unknown_member: unknownMember } : {}),
      ...(more?.factless ? { is_factless: true } : {}),
      ...(more?.base ? { base_fact_entity_id: id(`entity:${more.base}`) } : {}),
      ...(more?.junk ? { dim_kind: "junk" as const } : {}),
    });
  }

  for (const [key, rule, inputs] of CALCULATIONS) {
    const row = db.attribute.find((a) => a.id === id(`attribute:${key}`))!;
    Object.assign(row, { is_calculated: true, calc_rule: rule });
    inputs.forEach((input, i) => db.attribute_input.push({ ...std(`attribute-input:${key}<${input}`, atOf(starOf(key))), attribute_id: row.id, input_attribute_id: id(`attribute:${input}`), sort_order: i }));
  }

  for (const [attr, additivity, semiNote] of MEASURES) cubeMeasures.push({ ...std(`cube-measure:${attr}`, atOf(starOf(attr))), attribute_id: id(`attribute:${attr}`), additivity, semi_note: semiNote ?? null });

  for (const [key, dimension, fact, label, role, factKey] of RELATIONSHIPS) {
    const at = [atOf(dimension), atOf(fact)].sort()[1]!;
    db.relationship.push({
      ...std(`relationship:${key}`, at),
      from_entity_id: id(`entity:${dimension}`),
      to_entity_id: id(`entity:${fact}`),
      label,
      from_min: 1,
      from_max: "1",
      to_min: 0,
      to_max: "n",
      description: null,
      from_role: role,
      to_role: null,
    });
    cubeKeys.push({ ...std(`cube-key:${key}`, at), relationship_id: id(`relationship:${key}`), attribute_id: id(`attribute:${fact}.${factKey}`) });
  }
  db.relationship.push({
    ...std(`relationship:${OUTRIGGER.key}`),
    from_entity_id: id(`entity:${OUTRIGGER.one}`),
    to_entity_id: id(`entity:${OUTRIGGER.many}`),
    label: OUTRIGGER.label,
    from_min: 1,
    from_max: "1",
    to_min: 0,
    to_max: "n",
    description: null,
    from_role: OUTRIGGER.role,
    to_role: null,
  });

  for (const [attr, value] of UNKNOWN_VALUES) cubeAttributes.push({ ...std(`cube-attribute:${attr}`), attribute_id: id(`attribute:${attr}`), unknown_value: value });

  // written by Alex, approved by Sam (H5.10)
  for (const [target, inputs, kind, rule, lookup] of MAPPINGS) {
    const key = `cube-mapping:${target}`;
    const at = atOf(starOf(target));
    const approvedAt = approvedOf(starOf(target));
    cubeMappings.push({
      ...std(key, at),
      version: 2,
      updated_at: approvedAt,
      updated_by: SAM,
      attribute_id: id(`attribute:${target}`),
      kind,
      rule_expression: rule,
      status: "approved",
      note: null,
      approved_by: SAM,
      approved_at: approvedAt,
      lookup_relationship_id: lookup ? logical(`relationship:${lookup.via}`) : null,
      lookup_default: lookup?.unknown ?? null,
    });
    inputs.forEach((input, i) => cubeMappingInputs.push({ ...std(`${key}<${input}`, at), mapping_id: id(key), attribute_id: logical(`attribute:${input}`), sort_order: i }));
  }

  for (const [canvas, cards] of Object.entries(EXAMPLE_STAR_LAYOUT) as [ExampleCanvas, Record<string, [number, number]>][]) {
    for (const [key, xy] of Object.entries(cards)) db.canvas_item.push(exampleCard(canvas, `star:${key}`, { entity_id: id(`entity:${key}`), source_table_id: null, requirement_id: null }, xy));
  }

  const { workspace_id: _ws, ...licence } = std("licence");
  void _ws;
  db.organization_licence.push({ ...licence, organization_id: EXAMPLE_IDS.organization, module: "infocube" });
  const workspace = db.workspace.find((w) => w.id === WS);
  if (workspace) workspace.infocube = true;
}
