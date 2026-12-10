// A wide bus matrix (slice 49, AC-6): 30 dimensions and 8 facts in a concept of their own, "Wide bus", added beside the
// Sales star. Test and check data only: slice 49's e2e fixture (`wideBus`) and ui:check's own data file; never the seed,
// the demo or KB. Each fact uses some dimensions (one relationship each, carried by a key); the last three dimensions
// are used by no fact ("unused"), the first ones by several ("conformed").

import { seedId } from "@/data/local/seed-model";
import type { DevDb } from "@/data/local/schema";
import type { Uuid } from "@/domain/ids";
import type { Attribute } from "@/domain/types";
import { typeColumns, type History } from "../domain/types";
import type { InfoCubeDb } from "./tables";

export const WIDE_BUS_DIMENSIONS = [
  "Date", "Customer", "Product", "Store", "Region", "Channel", "Promotion", "Currency", "Employee", "Supplier",
  "Warehouse", "Carrier", "Payment Method", "Campaign", "Account", "Contract", "Device", "Language", "Loyalty Tier",
  "Price List", "Return Reason", "Season", "Segment", "Ship Mode", "Tax Code", "Time of Day", "Unit of Measure",
  "Weather", "Web Page", "Order Flags",
].map((n) => `Dim ${n}`);

export const WIDE_BUS_FACTS: [name: string, grain: string][] = [
  ["Fact Retail Sales", "One sales line"],
  ["Fact Returns", "One returned item"],
  ["Fact Inventory", "One product per store per day"],
  ["Fact Shipments", "One shipment line"],
  ["Fact Payments", "One payment"],
  ["Fact Web Sessions", "One session"],
  ["Fact Promotions", "One product per promotion per day"],
  ["Fact Purchases", "One purchase order line"],
];

const HISTORIES: History[] = ["keep", "overwrite", "history"];

/** Which dimensions (by index) a fact uses: every fact the first four; then a stride; the last three none. */
const usesOf = (fact: number): number[] => {
  const out = [0, 1, 2, 3];
  for (let d = 4; d < WIDE_BUS_DIMENSIONS.length - 3; d++) if ((d + fact) % (fact + 2) === 0) out.push(d);
  return out;
};

export interface WideBusTarget {
  workspaceId: Uuid;
  authorId: Uuid;
}

/** Adds the wide bus to a file that has InfoCube's tables; false when it is there already. */
export function addWideBus(db: DevDb & Partial<InfoCubeDb>, t: WideBusTarget, at: string = new Date().toISOString()): boolean {
  const ws = t.workspaceId;
  const id = (key: string) => seedId(ws, `wide-bus:${key}`);
  if (db.concept.some((c) => c.id === id("concept"))) return false;
  const std = (key: string) => ({ id: id(key), workspace_id: ws, version: 1, created_at: at, created_by: t.authorId, updated_at: at, updated_by: t.authorId, deleted_at: null });
  const cubeEntities = (db.cube_entity ??= []);
  const cubeKeys = (db.cube_key ??= []);
  const order = Math.max(0, ...db.concept.filter((c) => c.workspace_id === ws).map((c) => c.sort_order)) + 1;
  const anyConcept = db.concept.find((c) => c.workspace_id === ws)!;
  db.concept.push({ ...anyConcept, ...std("concept"), name: "Wide bus", sort_order: order, description_html: null, description_text: null });

  const attribute = (key: string, entity: string, name: string, i: number, flag: "PK" | "FK"): Attribute => ({
    ...std(`attribute:${key}`),
    entity_id: id(`entity:${entity}`),
    name,
    alias: null,
    sort_order: i,
    data_type: "integer",
    custom_type: null,
    type_length: null,
    type_precision: null,
    type_scale: null,
    is_primary_key: flag === "PK",
    is_foreign_key: flag === "FK",
    is_business_key: false,
    is_pii: false,
    is_nullable: false,
    definition_html: null,
    definition_text: null,
    copied_from_attribute_id: null,
    is_calculated: false,
    calc_rule: null,
  });
  const entity = (key: string, name: string) => ({
    ...std(`entity:${key}`),
    concept_id: id("concept"),
    name,
    alias: null,
    model_level: "dimensional" as const,
    stereotype: "object",
    definition_html: null,
    definition_text: null,
  });

  WIDE_BUS_DIMENSIONS.forEach((name, d) => {
    db.entity.push(entity(`d${d}`, name));
    db.attribute.push(attribute(`d${d}.key`, `d${d}`, "key", 0, "PK"));
    cubeEntities.push({ ...std(`cube-entity:d${d}`), entity_id: id(`entity:d${d}`), role: "dimension", grain: null, ...typeColumns("dimension", HISTORIES[d % 3]) });
  });
  WIDE_BUS_FACTS.forEach(([name, grain], f) => {
    db.entity.push(entity(`f${f}`, name));
    cubeEntities.push({ ...std(`cube-entity:f${f}`), entity_id: id(`entity:f${f}`), role: "fact", grain, ...typeColumns("fact") });
    usesOf(f).forEach((d, i) => {
      const key = `${WIDE_BUS_DIMENSIONS[d]!.slice(4).toLowerCase().replace(/ /g, "_")}_key`;
      db.attribute.push(attribute(`f${f}.${d}`, `f${f}`, key, i, "FK"));
      const rel = `relationship:d${d}>f${f}`;
      db.relationship.push({
        ...std(rel),
        from_entity_id: id(`entity:d${d}`),
        to_entity_id: id(`entity:f${f}`),
        label: "describes",
        from_min: 1,
        from_max: "1",
        to_min: 0,
        to_max: "n",
        description: null,
        from_role: null,
        to_role: null,
      });
      cubeKeys.push({ ...std(`cube-key:${rel}`), relationship_id: id(rel), attribute_id: id(`attribute:f${f}.${d}`) });
    });
  });
  return true;
}
