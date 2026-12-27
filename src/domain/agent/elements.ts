// The agent's elements (slice 65, step 2): every object of a `model/v1` file by its id, with its kind, name and path, read
// from the file the model export writes (A1), so an answer holds the export's own objects and names and never a second
// description of them. A module adds the objects of its own section through `AgentModule`; this file never names one. Pure.

import type { Uuid } from "../ids";

/** An object of the file as it stands there (a fragment of `model/v1`). */
export type Fragment = Record<string, unknown>;

/** What an element is to the rules: a module's own kinds of entity are entities, its mappings are its own. */
export type ElementShape =
  | "concept"
  | "entity"
  | "attribute"
  | "relationship"
  | "source_system"
  | "source_table"
  | "source_column"
  | "source_relationship"
  | "mapping"
  | "requirement"
  | "project"
  | "module";

export interface AgentElement {
  readonly kind: string;
  readonly shape: ElementShape;
  readonly id: Uuid;
  readonly name: string;
  readonly path: string;
  /** Its alias, or a requirement's key. */
  readonly alias?: string;
  /** Its definition, description, comment and note: what a search reads besides the name and the alias. */
  readonly texts: readonly string[];
  /** Its object in the file. */
  readonly data: Fragment;
  /** What holds it: an attribute's entity, a column's table, a table's system. */
  readonly ownerId?: Uuid;
}

/** The kinds InfoMapper's sections give, in the order a search lists them. */
export const CORE_KINDS = ["concept", "entity", "attribute", "relationship", "source_system", "source_table", "source_column", "source_relationship", "mapping", "requirement", "project"] as const;

export const listOf = (v: unknown): Fragment[] => (Array.isArray(v) ? (v as Fragment[]) : []);
export const textOf = (v: unknown): string | undefined => (typeof v === "string" && v !== "" ? v : undefined);
const texts = (...v: unknown[]): string[] => v.flatMap((x) => textOf(x) ?? []);

/** An entity (a module's too) and its attributes. */
export function entityElements(entity: Fragment, kind: string): AgentElement[] {
  const id = entity.id as Uuid;
  const name = String(entity.name);
  return [
    { kind, shape: "entity", id, name, path: name, alias: textOf(entity.alias), texts: texts(entity.definition), data: entity },
    ...listOf(entity.attributes).map((a): AgentElement => {
      const own = String(a.name);
      return { kind: "attribute", shape: "attribute", id: a.id as Uuid, name: own, path: `${name}.${own}`, alias: textOf(a.alias), texts: texts(a.definition), data: a, ownerId: id };
    }),
  ];
}

export function relationshipElement(r: Fragment): AgentElement {
  const path = `${String(r.from)} → ${String(r.to)}`;
  return { kind: "relationship", shape: "relationship", id: r.id as Uuid, name: textOf(r.label) ?? path, path, texts: texts(r.description, r.from_role, r.to_role), data: r };
}

/** A mapping, a module's too: named by what it reads and what it feeds. `input`: the inputs' key ("column", "attribute"). */
export function mappingElement(m: Fragment, kind: string, shape: "mapping" | "module", input: string): AgentElement {
  const target = String(m.target);
  const read = listOf(m.inputs).map((i) => String(i[input]));
  return { kind, shape, id: m.id as Uuid, name: `${read.join(", ") || "?"} → ${target}`, path: target, texts: texts(m.note), data: m };
}

/** InfoMapper's elements of a file, section by section in the file's order. */
export function coreElements(file: Fragment): AgentElement[] {
  const out: AgentElement[] = [];
  for (const c of listOf(file.concepts)) out.push({ kind: "concept", shape: "concept", id: c.id as Uuid, name: String(c.name), path: String(c.name), texts: texts(c.definition), data: c });
  for (const e of listOf(file.entities)) out.push(...entityElements(e, "entity"));
  for (const r of listOf(file.relationships)) out.push(relationshipElement(r));
  const sources = (file.sources ?? {}) as Fragment;
  for (const s of listOf(sources.systems)) {
    const system = String(s.name);
    out.push({ kind: "source_system", shape: "source_system", id: s.id as Uuid, name: system, path: system, texts: texts(s.description), data: s });
    for (const t of listOf(s.tables)) {
      const path = `${system}:${texts(t.database, t.schema, t.name).join(".")}`;
      out.push({ kind: "source_table", shape: "source_table", id: t.id as Uuid, name: String(t.name), path, texts: texts(t.comment, t.note), data: t, ownerId: s.id as Uuid });
      for (const c of listOf(t.columns))
        out.push({ kind: "source_column", shape: "source_column", id: c.id as Uuid, name: String(c.name), path: `${path}.${String(c.name)}`, texts: texts(c.comment, c.note), data: c, ownerId: t.id as Uuid });
    }
  }
  for (const r of listOf(sources.relationships))
    out.push({ kind: "source_relationship", shape: "source_relationship", id: r.id as Uuid, name: String(r.name), path: `${String(r.from)} → ${String(r.to)}`, texts: [], data: r });
  for (const m of listOf(file.mappings)) out.push(mappingElement(m, "mapping", "mapping", "column"));
  for (const r of listOf(file.requirements))
    out.push({ kind: "requirement", shape: "requirement", id: r.id as Uuid, name: String(r.name), path: String(r.key), alias: String(r.key), texts: texts(r.description), data: r });
  for (const p of listOf(file.projects)) out.push({ kind: "project", shape: "project", id: p.id as Uuid, name: String(p.name), path: String(p.name), texts: texts(p.description), data: p });
  return out;
}

/** A file with its elements by id. */
export interface AgentModel {
  readonly file: Fragment;
  readonly elements: readonly AgentElement[];
  readonly byId: ReadonlyMap<Uuid, AgentElement>;
}

/** What a filter keeps, as far as InfoMapper's own sections say (`narrow.ts`). */
export interface Kept {
  readonly conceptId?: Uuid;
  /** With a source system: the attributes of the entities it feeds; a module's objects fed by one of them are kept. */
  readonly fedFrom?: ReadonlySet<Uuid>;
  readonly entities: Set<Uuid>;
  readonly attributes: Set<Uuid>;
}

/** What a module gives the agent's tools: its section's elements, an element's neighbours in it, the section narrowed. */
export interface AgentModule {
  /** Its section's key in the file. */
  readonly key: string;
  /** The kinds it adds, after InfoMapper's. */
  readonly kinds: readonly string[];
  elements(section: Fragment): AgentElement[];
  /** Its objects around an element of any kind (keys of its own beside InfoMapper's; a shared key's lists are joined). */
  neighbours(element: AgentElement, model: AgentModel, section: Fragment): Readonly<Record<string, readonly Fragment[]>>;
  /** The section narrowed; adds the entities and attributes it keeps to `kept`. */
  narrow(section: Fragment, kept: Kept): Fragment;
}

export function agentModel(file: Fragment, modules: readonly AgentModule[]): AgentModel {
  const elements = [...coreElements(file), ...modules.flatMap((m) => (file[m.key] ? m.elements(file[m.key] as Fragment) : []))];
  return { file, elements, byId: new Map(elements.map((e) => [e.id, e])) };
}

/** An element named in an answer. */
export interface ElementRef {
  readonly kind: string;
  readonly id: Uuid;
  readonly name: string;
  readonly path: string;
}
export const refOf = ({ kind, id, name, path }: AgentElement): ElementRef => ({ kind, id, name, path });

const UUID = /[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/gi;
/** The elements a text names by their ids, each once (slice 70: what the chat's links may lead to). */
export const namedIn = (text: string, { byId }: AgentModel): AgentElement[] => [...new Set(text.match(UUID))].flatMap((id) => byId.get(id) ?? []);

/** An element's name where it stands alone, as in a link or a step of the chat: a row with its card, a requirement with its key. */
export function standaloneName(e: AgentElement, { byId }: AgentModel): string {
  if (e.shape === "attribute") return e.path;
  if (e.shape === "source_column") return `${byId.get(e.ownerId!)?.name ?? "?"}.${e.name}`;
  return e.shape === "requirement" ? `${e.alias} ${e.name}` : e.name;
}

/** The ids an element stands for: an entity with its attributes, a table with its columns, anything else itself. */
export function withRows(e: AgentElement): Set<Uuid> {
  const rows = e.shape === "entity" ? listOf(e.data.attributes) : e.shape === "source_table" ? listOf(e.data.columns) : [];
  return new Set([e.id, ...rows.map((r) => r.id as Uuid)]);
}
