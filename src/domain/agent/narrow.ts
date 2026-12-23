// A `model/v1` file narrowed (slice 65, `get_model_export`): to chosen sections, to one source system, to one concept,
// or to any of them together. Every object kept is the export's own, whole; the rule is one step around the filter:
//
// - **A concept:** its entities (a module's too), the mappings onto them, the source tables those read, the
//   relationships with one of them at either end.
// - **A source system:** the system with its tables, the mappings that read it, the entities those feed, their concepts
//   and relationships; a module's entities fed by them.
// - **Both:** the mappings that read the system and feed the concept, and only the tables and entities they join.
// - Requirements with a link to anything kept (whole, with all their links); a project's lists cut to what is kept, and a
//   project without any left out. The head and the dictionaries stay as they are.
//
// A reference may then name an object outside the answer (a relationship's other end): it has the id to ask for. Pure.

import type { Uuid } from "../ids";
import { listOf, type AgentModule, type Fragment, type Kept } from "./elements";
import { linkTarget } from "./neighbours";

export interface FileFilter {
  readonly systemId?: Uuid;
  readonly conceptId?: Uuid;
}

/** The file's head, in every answer of the export. */
export const HEAD_KEYS = ["infomapper", "format_revision", "state", "workspace"] as const;
/** InfoMapper's sections; a module's are its key. */
export const CORE_SECTIONS = ["dictionaries", "concepts", "entities", "relationships", "sources", "mappings", "requirements", "projects"] as const;

export function filterFile(file: Fragment, { systemId, conceptId }: FileFilter, modules: readonly AgentModule[]): Fragment {
  if (!systemId && !conceptId) return file;
  const entities = listOf(file.entities);
  const systems = listOf((file.sources as Fragment | undefined)?.systems);
  const rowsOf = (rows: readonly Fragment[]) => rows.map((r) => r.id as Uuid);
  const attributesOf = (list: readonly Fragment[]) => new Set(list.flatMap((e) => rowsOf(listOf(e.attributes))));

  const ofSystem = systemId ? new Set(systems.filter((s) => s.id === systemId).flatMap((s) => listOf(s.tables).flatMap((t) => rowsOf(listOf(t.columns))))) : null;
  const ofConcept = conceptId ? attributesOf(entities.filter((e) => e.concept_id === conceptId)) : null;
  const readsSystem = (m: Fragment) => !ofSystem || listOf(m.inputs).some((i) => ofSystem.has(i.column_id as Uuid));
  const mappings = listOf(file.mappings).filter((m) => readsSystem(m) && (!ofConcept || ofConcept.has(m.target_id as Uuid)));
  const targets = new Set(mappings.map((m) => m.target_id as Uuid));
  const fed = (e: Fragment, onto: ReadonlySet<Uuid>) => listOf(e.attributes).some((a) => onto.has(a.id as Uuid));
  const keptEntities = entities.filter((e) => (!conceptId || e.concept_id === conceptId) && (!systemId || fed(e, targets)));

  // the tables: a whole system on its own, else those the kept mappings read
  const read = new Set(mappings.flatMap((m) => listOf(m.inputs).map((i) => i.column_id as Uuid)));
  const keptSystems = systems.flatMap((s) => {
    if (systemId && s.id !== systemId) return [];
    if (!conceptId) return [s];
    const tables = listOf(s.tables).filter((t) => listOf(t.columns).some((c) => read.has(c.id as Uuid)));
    return tables.length ? [{ ...s, tables }] : [];
  });
  const keptTables = keptSystems.flatMap((s) => listOf(s.tables));
  const tableIds = new Set(rowsOf(keptTables));

  const systemTargets = ofSystem ? new Set(listOf(file.mappings).filter(readsSystem).map((m) => m.target_id as Uuid)) : null;
  const kept: Kept = {
    ...(conceptId ? { conceptId } : {}),
    ...(systemTargets ? { fedFrom: attributesOf(entities.filter((e) => fed(e, systemTargets))) } : {}),
    entities: new Set(rowsOf(keptEntities)),
    attributes: attributesOf(keptEntities),
  };
  const logical = new Set(kept.entities);
  const sections = Object.fromEntries(modules.flatMap((m) => (file[m.key] ? [[m.key, m.narrow(file[m.key] as Fragment, kept)]] : [])));

  const all = new Set<Uuid>([...kept.entities, ...kept.attributes, ...rowsOf(mappings), ...tableIds, ...keptTables.flatMap((t) => rowsOf(listOf(t.columns)))]);
  const requirements = listOf(file.requirements).filter((r) => listOf(r.links).some((l) => all.has(linkTarget(l))));
  const requirementIds = new Set(rowsOf(requirements));
  const projects = listOf(file.projects).flatMap((p) => {
    const cut = {
      entities: listOf(p.entities).filter((x) => kept.entities.has(x.entity_id as Uuid)),
      tables: listOf(p.tables).filter((x) => tableIds.has(x.table_id as Uuid)),
      requirements: listOf(p.requirements).filter((x) => requirementIds.has(x.requirement_id as Uuid)),
    };
    if (!cut.entities.length && !cut.tables.length && !cut.requirements.length) return [];
    return [Object.fromEntries(Object.entries({ ...p, ...cut }).filter(([, v]) => !Array.isArray(v) || v.length > 0))];
  });
  const concepts = new Set([...keptEntities.map((e) => e.concept_id), ...(conceptId ? [conceptId] : [])]);
  const sourceRelationships = listOf((file.sources as Fragment | undefined)?.relationships).filter((r) => tableIds.has(r.from_id as Uuid) || tableIds.has(r.to_id as Uuid));
  const narrowed: Fragment = {
    concepts: listOf(file.concepts).filter((c) => concepts.has(c.id)),
    entities: keptEntities,
    relationships: listOf(file.relationships).filter((r) => logical.has(r.from_id as Uuid) || logical.has(r.to_id as Uuid)),
    sources: { systems: keptSystems, ...(sourceRelationships.length ? { relationships: sourceRelationships } : {}) },
    mappings,
    requirements,
    projects,
    ...sections,
  };
  // the file's own key order; a list the filter left empty stays, so it reads as "none", not as "not asked"
  return Object.fromEntries(Object.entries(file).map(([k, v]) => [k, k in narrowed ? narrowed[k] : v]));
}

/** The head and the chosen sections, in the file's order; none chosen: all of them. */
export function pickSections(file: Fragment, sections: readonly string[] | undefined): Fragment {
  if (!sections?.length) return file;
  const keys = new Set<string>([...HEAD_KEYS, ...sections]);
  return Object.fromEntries(Object.entries(file).filter(([k]) => keys.has(k)));
}
