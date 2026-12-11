// The help's example, InfoCube's part (slice 48, step 2a; prototype 13b's `bikeModel()`, "InfoCube: Fact Rental and its
// dimensions"): Fact Rental (a transaction, one row per rental) with Dim Customer (SCD 2), Dim Bike (SCD 1, two lookups
// through Bike Model → Bike, its unknown member's values), Dim Station (SCD 1, two roles) and Dim Date (SCD 0, two roles,
// no unknown member), the measures, each relationship's key, the dimensional mappings (written by Alex Modeller, approved
// by Sam Reviewer), the dimensional cards on the topic canvases, the example's InfoCube licence and InfoCube on (H5.6).
// Run after `addExampleModel` (`src/data/example/seed.ts`) by `buildExampleDb` (`src/compose/example-seed.ts`).

import { EXAMPLE_APPROVED_AT, EXAMPLE_AT, EXAMPLE_IDS, EXAMPLE_PEOPLE, exampleId, type ExampleCanvas } from "@/data/example/ids";
import { exampleCard } from "@/data/example/seed";
import type { DevDb } from "@/data/local/schema";
import type { LogicalType } from "@/domain/types";
import { typeColumns, type Additivity, type CubeMappingKind, type CubeRole, type FactType, type History } from "../domain/types";
import type { InfoCubeDb } from "./tables";

const AT = EXAMPLE_AT;
const ALEX = EXAMPLE_PEOPLE.alex.id;
const SAM = EXAMPLE_PEOPLE.sam.id;
const WS = EXAMPLE_IDS.workspace;
const id = (key: string) => exampleId(`infocube:${key}`);
/** A row of the logical model (InfoMapper's part). */
const logical = exampleId;

const std = (key: string) => ({ id: id(key), workspace_id: WS, version: 1, created_at: AT, created_by: ALEX, updated_at: AT, updated_by: ALEX, deleted_at: null });

const STAR: [key: string, concept: string, name: string, role: CubeRole, definition: string, grain: string | null, history: History | null, factType: FactType | null, unknownMember: boolean | null][] = [
  ["rental", "rent", "Fact Rental", "fact", "One row per rental.", "One row per rental", null, "transaction", null],
  ["customer", "cust", "Dim Customer", "dimension", "The customer as reports see it, with its history.", null, "history", null, true],
  ["bike", "fleet", "Dim Bike", "dimension", "Each bike with its model's name and type.", null, "overwrite", null, true],
  ["station", "place", "Dim Station", "dimension", "Stations; used twice by Fact Rental, as start and as end.", null, "overwrite", null, true],
  ["date", "rent", "Dim Date", "dimension", "Generated calendar, one row per day; used twice, as start and end date.", null, "keep", null, false],
];

const ATTRIBUTES: Record<string, [name: string, type: LogicalType, flag?: "PK" | "FK"][]> = {
  rental: [["start_date_key", "integer", "FK"], ["end_date_key", "integer", "FK"], ["start_station_key", "integer", "FK"], ["end_station_key", "integer", "FK"], ["customer_key", "integer", "FK"], ["bike_key", "integer", "FK"], ["rental_number", "string"], ["price", "decimal"], ["duration_min", "integer"], ["distance_km", "decimal"], ["price_per_km", "decimal"]],
  customer: [["customer_key", "integer", "PK"], ["customer_number", "string"], ["full_name", "string"], ["home_district", "string"]],
  bike: [["bike_key", "integer", "PK"], ["serial_number", "string"], ["model_name", "string"], ["bike_type", "string"]],
  station: [["station_key", "integer", "PK"], ["station_code", "string"], ["station_name", "string"], ["district", "string"]],
  date: [["date_key", "integer", "PK"], ["calendar_date", "date"], ["year", "integer"], ["month", "integer"]],
};

/** A calculated attribute of the fact (slice 18): price_per_km from price and distance_km. */
const CALCULATIONS: [attribute: string, rule: string, inputs: string[]][] = [["rental.price_per_km", "price / NULLIF(distance_km, 0)", ["rental.price", "rental.distance_km"]]];

/** Each dimension's relationships to the fact (the dimension the 1..1 end, its role at its own end) and the fact's key. */
const RELATIONSHIPS: [key: string, dimension: string, label: string, role: string | null, factKey: string][] = [
  ["dcust", "customer", "describes", null, "customer_key"],
  ["dbike", "bike", "describes", null, "bike_key"],
  ["dstart", "station", "starts", "Start station", "start_station_key"],
  ["dend", "station", "ends", "End station", "end_station_key"],
  ["ddstart", "date", "dates", "Start date", "start_date_key"],
  ["ddend", "date", "dates", "End date", "end_date_key"],
];

const MEASURES: [attribute: string, additivity: Additivity][] = [
  ["price", "additive"],
  ["duration_min", "additive"],
  ["distance_km", "additive"],
  ["price_per_km", "non"],
];

/** Dim Bike's unknown member's typed values (slice 22); the other attributes take their defaults. */
const UNKNOWN_VALUES: [attribute: string, value: string][] = [
  ["bike.bike_key", "-1"],
  ["bike.serial_number", "Unknown"],
  ["bike.model_name", "Unknown model"],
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
};

/** Adds InfoCube's part of the example to the file `addExampleModel` filled. */
export function addExampleStar(db: DevDb & Partial<InfoCubeDb>): void {
  const cubeEntities = (db.cube_entity ??= []);
  const cubeMeasures = (db.cube_measure ??= []);
  const cubeKeys = (db.cube_key ??= []);
  const cubeMappings = (db.cube_mapping ??= []);
  const cubeMappingInputs = (db.cube_mapping_input ??= []);
  const cubeAttributes = (db.cube_attribute ??= []);

  for (const [key, concept, name, role, definition, grain, history, factType, unknownMember] of STAR) {
    db.entity.push({ ...std(`entity:${key}`), concept_id: logical(`concept:${concept}`), name, alias: null, model_level: "dimensional", stereotype: "object", definition_html: `<p>${definition}</p>`, definition_text: definition });
    ATTRIBUTES[key]!.forEach(([attr, type, flag], i) => {
      db.attribute.push({
        ...std(`attribute:${key}.${attr}`),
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
        is_business_key: false,
        is_pii: false,
        is_nullable: !flag,
        definition_html: null,
        definition_text: null,
        copied_from_attribute_id: null,
        is_calculated: false,
        calc_rule: null,
      });
    });
    const types = typeColumns(role, history ?? undefined);
    cubeEntities.push({
      ...std(`cube-entity:${key}`),
      entity_id: id(`entity:${key}`),
      role,
      grain,
      ...types,
      ...(factType ? { fact_type: factType } : {}),
      ...(unknownMember !== null ? { has_unknown_member: unknownMember } : {}),
    });
  }

  for (const [key, rule, inputs] of CALCULATIONS) {
    const row = db.attribute.find((a) => a.id === id(`attribute:${key}`))!;
    Object.assign(row, { is_calculated: true, calc_rule: rule });
    inputs.forEach((input, i) => db.attribute_input.push({ ...std(`attribute-input:${key}<${input}`), attribute_id: row.id, input_attribute_id: id(`attribute:${input}`), sort_order: i }));
  }

  for (const [attr, additivity] of MEASURES) cubeMeasures.push({ ...std(`cube-measure:rental.${attr}`), attribute_id: id(`attribute:rental.${attr}`), additivity, semi_note: null });

  for (const [key, dimension, label, role, factKey] of RELATIONSHIPS) {
    db.relationship.push({
      ...std(`relationship:${key}`),
      from_entity_id: id(`entity:${dimension}`),
      to_entity_id: id("entity:rental"),
      label,
      from_min: 1,
      from_max: "1",
      to_min: 0,
      to_max: "n",
      description: null,
      from_role: role,
      to_role: null,
    });
    cubeKeys.push({ ...std(`cube-key:${key}`), relationship_id: id(`relationship:${key}`), attribute_id: id(`attribute:rental.${factKey}`) });
  }

  for (const [attr, value] of UNKNOWN_VALUES) cubeAttributes.push({ ...std(`cube-attribute:${attr}`), attribute_id: id(`attribute:${attr}`), unknown_value: value });

  // written by Alex, approved by Sam (H5.10)
  for (const [target, inputs, kind, rule, lookup] of MAPPINGS) {
    const key = `cube-mapping:${target}`;
    cubeMappings.push({
      ...std(key),
      version: 2,
      updated_at: EXAMPLE_APPROVED_AT,
      updated_by: SAM,
      attribute_id: id(`attribute:${target}`),
      kind,
      rule_expression: rule,
      status: "approved",
      note: null,
      approved_by: SAM,
      approved_at: EXAMPLE_APPROVED_AT,
      lookup_relationship_id: lookup ? logical(`relationship:${lookup.via}`) : null,
      lookup_default: lookup?.unknown ?? null,
    });
    inputs.forEach((input, i) => cubeMappingInputs.push({ ...std(`${key}<${input}`), mapping_id: id(key), attribute_id: logical(`attribute:${input}`), sort_order: i }));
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
