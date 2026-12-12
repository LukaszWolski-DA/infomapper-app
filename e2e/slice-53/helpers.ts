// Slice 53's steps: chapter G's topics, Learn: G's canvases and InfoCube's rows of the example by their seed keys.

import { exampleId } from "../../src/data/example/ids";
import { exampleCanvasUrl } from "../slice-48/helpers";

/** Chapter G's eleven new topics, in the help's order (D-G1). */
export const G_TOPICS = ["g_createdim", "g_feeds", "g_lookups", "g_calcmeasure", "g_outriggers", "g_junk", "g_periodic", "g_accumulating", "g_factless", "g_aggregate", "g_busmatrix"] as const;

/** A canvas of Learn: G InfoCube, with an arrival's query. */
export const learnG = (canvas: string, query = "") => exampleCanvasUrl("Learn: G InfoCube", `Topic: ${canvas}`, query);

/** InfoCube's rows of the example: "{star key}" or "{star key}.{attribute}". */
export const cubeEntity = (key: string) => exampleId(`infocube:entity:${key}`);
export const cubeAttribute = (key: string) => exampleId(`infocube:attribute:${key}`);
