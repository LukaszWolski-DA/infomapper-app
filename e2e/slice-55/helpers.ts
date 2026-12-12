// Slice 55's steps: chapters E's and I's topics, Learn: E's canvases and the example's requirements by their seed keys.

import { exampleId } from "../../src/data/example/ids";
import { EXAMPLE, exampleCanvasUrl } from "../slice-48/helpers";

/** Chapter E's six topics and chapter I's two, in the help's order. */
export const E_TOPICS = ["e_kinds", "e_breakdown", "e_linking", "e_coverage", "e_cards", "e_focus"] as const;
export const I_TOPICS = ["i_create", "i_compare"] as const;

/** A canvas of Learn: E Requirements, with an arrival's query. */
export const learnE = (canvas: string, query = "") => exampleCanvasUrl("Learn: E Requirements", `Topic: ${canvas}`, query);

/** A requirement's id by its key (BR-1 …). */
export const req = (key: string) => exampleId(`requirement:${key}`);

/** The example's Baselines tab, with a query's rest. */
export const baselinesTab = (rest = "") => `/w/${EXAMPLE.workspace}?tab=baselines${rest}`;

/** Escapes a text for a regular expression. */
export const re = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
