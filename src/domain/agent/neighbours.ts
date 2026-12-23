// One element with what is around it (slice 65, A2 `get_element`): the objects of the same `model/v1` file that name it
// by id, so live and a baseline read alike. Direct neighbours only; paths to the ends are `lineage.ts`' (AD-42). Pure.

import type { Uuid } from "../ids";
import { listOf, refOf, withRows, type AgentElement, type AgentModel, type AgentModule, type ElementRef, type Fragment } from "./elements";

/** A requirement's link target ids. */
export const linkTarget = (l: Fragment): Uuid => (l.attribute_id ?? l.entity_id ?? l.mapping_id ?? l.column_id ?? l.table_id) as Uuid;

/** The requirements linked to one of the ids: named, with the links that say so. */
function linkedRequirements(file: Fragment, ids: ReadonlySet<Uuid>): Fragment[] {
  return listOf(file.requirements).flatMap((r) => {
    const links = listOf(r.links).filter((l) => ids.has(linkTarget(l)));
    return links.length ? [{ requirement: r.key, requirement_id: r.id, name: r.name, kind: r.kind, status: r.status, links }] : [];
  });
}

export interface ElementView {
  readonly element: ElementRef & { readonly data: Fragment };
  /** What holds it. */
  readonly owner?: ElementRef;
  /** Lists by name; an empty one is left out. */
  readonly neighbours: Readonly<Record<string, readonly unknown[]>>;
}

export function elementView(model: AgentModel, e: AgentElement, modules: readonly AgentModule[]): ElementView {
  const { file, byId, elements } = model;
  const ids = withRows(e);
  const sources = (file.sources ?? {}) as Fragment;
  const refs = (pick: (x: AgentElement) => boolean): ElementRef[] => elements.filter(pick).map(refOf);
  const refsTo = (...targets: unknown[]): ElementRef[] => targets.flatMap((id) => (byId.has(id as Uuid) ? [refOf(byId.get(id as Uuid)!)] : []));
  const mappingsOf = (side: "in" | "out") => listOf(file.mappings).filter((m) => (side === "in" ? ids.has(m.target_id as Uuid) : listOf(m.inputs).some((i) => ids.has(i.column_id as Uuid))));
  const sourceKeys = () => listOf(sources.relationships).filter((r) => ids.has(r.from_id as Uuid) || ids.has(r.to_id as Uuid) || listOf(r.columns).some((c) => ids.has(c.from_id as Uuid) || ids.has(c.to_id as Uuid)));
  const classifications = () => {
    const scope = e.shape === "source_table" ? "table" : "column";
    const has = new Set(Array.isArray(e.data.classifications) ? (e.data.classifications as string[]) : []);
    return listOf((file.dictionaries as Fragment | undefined)?.classifications).filter((c) => c.scope === scope && has.has((c.code ?? c.name) as string));
  };

  const out: Record<string, unknown[]> = {};
  let data = e.data;
  switch (e.shape) {
    case "concept":
      out.entities = refs((x) => x.shape === "entity" && x.data.concept_id === e.id);
      break;
    case "entity":
    case "attribute":
      if (e.shape === "entity") {
        out.concept = refsTo(e.data.concept_id);
        out.relationships = listOf(file.relationships).filter((r) => r.from_id === e.id || r.to_id === e.id);
      } else {
        out.original = refsTo(e.data.copy_of_id);
        out.used_in_calculations = refs((x) => x.shape === "attribute" && listOf((x.data.calculated as Fragment | undefined)?.inputs).some((i) => i.attribute_id === e.id));
      }
      out.mappings_in = mappingsOf("in");
      out.copies = refs((x) => x.shape === "attribute" && ids.has(x.data.copy_of_id as Uuid));
      break;
    case "relationship":
      out.entities = refsTo(e.data.from_id, e.data.to_id);
      break;
    case "source_system": {
      // a whole system may be large: its tables by name, each read on its own
      const { tables, ...own } = e.data;
      data = own;
      out.tables = refsTo(...listOf(tables).map((t) => t.id));
      break;
    }
    case "source_table":
    case "source_column":
      out.classifications = classifications();
      out.mappings_out = mappingsOf("out");
      out.source_relationships = sourceKeys();
      break;
    case "source_relationship":
      out.tables = refsTo(e.data.from_id, e.data.to_id);
      break;
    case "mapping":
      out.target = refsTo(e.data.target_id);
      out.inputs = refsTo(...listOf(e.data.inputs).map((i) => i.column_id));
      break;
    case "requirement":
      out.part_of = refsTo(e.data.part_of_id);
      out.parts = refs((x) => x.shape === "requirement" && x.data.part_of_id === e.id);
      break;
    case "project":
    case "module":
      break;
  }
  if (e.shape !== "requirement") out.requirements = linkedRequirements(file, ids);
  for (const m of modules) {
    if (!file[m.key]) continue;
    for (const [k, rows] of Object.entries(m.neighbours(e, model, file[m.key] as Fragment))) out[k] = [...(out[k] ?? []), ...rows];
  }
  const owner = e.ownerId ? byId.get(e.ownerId) : undefined;
  return {
    element: { ...refOf(e), data },
    ...(owner ? { owner: refOf(owner) } : {}),
    neighbours: Object.fromEntries(Object.entries(out).filter(([, rows]) => rows.length > 0)),
  };
}
