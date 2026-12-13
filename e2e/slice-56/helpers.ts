// Slice 56's steps: chapter F's topics and Learn: F Canvas's canvases by their names.

import { exampleCanvasUrl } from "../slice-48/helpers";

/** Chapter F's nine topics, in the help's order. */
export const F_TOPICS = ["f_frames", "f_notes", "f_labels", "f_live", "f_focus", "f_changes", "f_names", "f_notation", "f_outline"] as const;

/** A canvas of Learn: F Canvas by its whole name, with an arrival's query. */
export const learnF = (canvas: string, query = "") => exampleCanvasUrl("Learn: F Canvas", canvas, query);

/** Escapes a text for a regular expression. */
export const re = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
