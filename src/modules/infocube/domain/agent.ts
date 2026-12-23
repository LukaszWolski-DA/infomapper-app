// InfoCube's part of the agent's read tools (slice 65): the elements of its section of the model export (`cube`), what
// they are to an element, and the section narrowed to a concept or a source system. Read from the file only. Pure.

import { entityElements, listOf, mappingElement, relationshipElement, withRows, type AgentModule, type Fragment } from "@/domain/agent/elements";
import type { Uuid } from "@/domain/ids";

const inputsIn = (m: Fragment, ids: ReadonlySet<Uuid>) => listOf(m.inputs).some((i) => ids.has(i.attribute_id as Uuid));

export const CUBE_AGENT: AgentModule = {
  key: "cube",
  kinds: ["fact", "dimension", "dimensional_mapping"],

  elements: (section) => [
    ...listOf(section.facts).flatMap((e) => entityElements(e, "fact")),
    ...listOf(section.dimensions).flatMap((e) => entityElements(e, "dimension")),
    ...listOf(section.relationships).map(relationshipElement),
    ...listOf(section.mappings).map((m) => mappingElement(m, "dimensional_mapping", "module", "attribute")),
  ],

  neighbours(e, { byId }, section): Record<string, Fragment[]> {
    const mappings = listOf(section.mappings);
    const refs = (...ids: unknown[]) =>
      ids.flatMap((id) => {
        const x = byId.get(id as Uuid);
        return x ? [{ kind: x.kind, id: x.id, name: x.name, path: x.path }] : [];
      });
    if (e.kind === "dimensional_mapping")
      return { target: refs(e.data.target_id), inputs: refs(...listOf(e.data.inputs).map((i) => i.attribute_id)), lookup_relationship: refs((e.data.lookup as Fragment | undefined)?.relationship_id) };
    if (e.shape === "relationship") return { dimensional_mappings_out: mappings.filter((m) => (m.lookup as Fragment | undefined)?.relationship_id === e.id) };
    if (e.shape !== "entity" && e.shape !== "attribute") return {};
    const ids = withRows(e);
    return {
      relationships: listOf(section.relationships).filter((r) => r.from_id === e.id || r.to_id === e.id),
      dimensional_mappings_in: mappings.filter((m) => ids.has(m.target_id as Uuid)),
      dimensional_mappings_out: mappings.filter((m) => inputsIn(m, ids)),
      aggregated_by: refs(...listOf(section.facts).filter((f) => f.aggregate_of_id === e.id).map((f) => f.id)),
    };
  },

  narrow(section, kept) {
    const { conceptId, fedFrom } = kept;
    const mappings = listOf(section.mappings);
    const fed = new Set(fedFrom ? mappings.filter((m) => inputsIn(m, fedFrom)).map((m) => m.target_id as Uuid) : []);
    const keeps = (e: Fragment) => (!conceptId || e.concept_id === conceptId) && (!fedFrom || listOf(e.attributes).some((a) => fed.has(a.id as Uuid)));
    const facts = listOf(section.facts).filter(keeps);
    const dimensions = listOf(section.dimensions).filter(keeps);
    const own = new Set([...facts, ...dimensions].map((e) => e.id as Uuid));
    const ownAttributes = new Set([...facts, ...dimensions].flatMap((e) => listOf(e.attributes).map((a) => a.id as Uuid)));
    // what the kept logical attributes feed, and what feeds the kept facts and dimensions
    const keptMappings = mappings.filter((m) => ownAttributes.has(m.target_id as Uuid) || inputsIn(m, kept.attributes));
    for (const id of own) kept.entities.add(id);
    for (const id of ownAttributes) kept.attributes.add(id);
    return { facts, dimensions, relationships: listOf(section.relationships).filter((r) => own.has(r.from_id as Uuid) || own.has(r.to_id as Uuid)), mappings: keptMappings };
  },
};
