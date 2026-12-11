// Slice 51's steps: chapter C's topics, and the example's logical model by name (the committed seed).

import seed from "../../src/data/example/example-db.json";
import { EXAMPLE, exampleCanvasUrl } from "../slice-48/helpers";

/** Chapter C's eleven new topics, in the help's order (Help 1's Keys and Calculated between them, D-C8). */
export const C_TOPICS = ["c_concepts", "c_entities", "c_attrs", "c_copy", "c_aliases", "c_rels", "c_roles", "c_self", "c_context", "c_informative", "c_conventions"] as const;

/** A canvas of Learn: C The logical model, with an arrival's query. */
export const learnC = (canvas: string, query = "") => exampleCanvasUrl("Learn: C The logical model", `Topic: ${canvas}`, query);

/** The example's logical rows by name. */
export const MODEL = {
  entity: EXAMPLE.entity,
  attribute: (entity: string, name: string) => seed.attribute.find((a) => a.entity_id === EXAMPLE.entity(entity) && a.name === name)!.id,
  relationship: (label: string) => seed.relationship.find((r) => r.label === label && seed.entity.some((e) => e.id === r.from_entity_id && e.model_level === "logical"))!.id,
};
