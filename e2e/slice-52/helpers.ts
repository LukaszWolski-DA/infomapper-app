// Slice 52's steps: chapter D's topics, and the example's mappings by their first input (the committed seed). An attribute
// may have two mappings since slice 52 (Station.geo_point): a mapping is named by its column, never by its attribute alone.

import { exampleId } from "../../src/data/example/ids";
import { exampleCanvasUrl } from "../slice-48/helpers";

/** Chapter D's five new topics, in the help's order (D-E6). */
export const D_TOPICS = ["d_combined", "d_statuses", "d_typecheck", "d_sentback", "d_notes"] as const;

/** A canvas of Learn: D Mappings, with an arrival's query. */
export const learnD = (canvas: string, query = "") => exampleCanvasUrl("Learn: D Mappings", `Topic: ${canvas}`, query);

/** A mapping's id by its seed key's parts: "{table}.{COLUMN}" → "{entity}.{attribute}", keys as the seed writes them. */
export const mappingId = (column: string, attribute: string) => exampleId(`mapping:${column}>${attribute}`);

export const LAT = mappingId("station_status.LAT", "station.geo_point");
export const LON = mappingId("station_status.LON", "station.geo_point");
