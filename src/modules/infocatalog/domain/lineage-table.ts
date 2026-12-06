// The lineage table's rows (slice 41, S41-01, S41-02, S41-06; acceptance § 3, C1 to C4, corrections 1 to 9; the
// prototype's `linSeed`, `linPaths`, `linCell` and `linRows`): one row per path over the ticked columns, built on the
// server over the catalog's read (C5) from InfoMapper's lineage function (AD-42) and the requirement index's lookup. It
// adds no rule of its own: the paths follow the lookup's maps (mappings and their input columns, calculation inputs,
// feeds), the requirements D-92's C1 (`requirementsOf`), the entity items D-31 (`entityItemRequirements`), a start's
// rows the drawer's Lineage sets (`lineageOf`). Pure.
//
// - **A path** (C2, correction 2): a source column → its mapping → a logical attribute (a calculated one through its
//   inputs' paths, recursively), → a dimensional attribute per feed (C4, only with that column) → a requirement that
//   concerns the attribute (C3) → a relationship of its entity (only with that column). A mapping of several columns is
//   one path per column. Then the workspace's unmapped columns, its requirements traced to nothing, and (C4, with the
//   Dimensional attribute column) the dimensional attributes no logical row reaches and the facts' and dimensions'
//   whole-entity requirements.
// - **A start** (C1): "Everything in the scope" takes every path; an item, or the search's results, the paths whose
//   every node is in the items' `lineageOf` sets, plus an entity's, a concept's or a table's own untouched attributes
//   and columns (gap rows). A relationship as the start keeps its own relationship only.
// - **Cells** hold their text, what they open (`ref`), their Show details and their export details; a row's cells are
//   the ticked columns' in the fixed order (`COLUMN_ORDER`), the same cells once.

import { foldText, foldedWords } from "@/domain/catalog/fold";
import type { CatalogRef } from "@/domain/catalog/details";
import type { LineageNode } from "@/domain/catalog/contribution";
import type { CatalogItem } from "@/domain/catalog/items";
import type { Uuid } from "@/domain/ids";
import type { LineageIndex, LineageTarget } from "@/domain/model/lineage";
import type { RequirementIndex } from "@/domain/model/requirement-index";
import { KIND_NAMES, STATUS_NAMES } from "@/domain/model/requirements";
import { formatAttributeType } from "@/domain/model/type-check";
import type { WorkspaceSnapshot } from "@/domain/model/workspace-model";
import type { Attribute, Entity, ModuleTable, Relationship, SourceColumn } from "@/domain/types";

// ---- the columns, the picks and the defaults ----

/** The columns that can be ticked, in the "Columns" pop-over's order. */
export const PICKABLE = ["system", "table", "col", "map", "concept", "entity", "attr", "dim", "req", "rel"] as const;
export type PickKey = (typeof PICKABLE)[number];
/** Every column a row may show, left to right (the workspace only with more than one in scope, the related entity with the relationship). */
export const COLUMN_ORDER = ["ws", "system", "table", "col", "map", "concept", "entity", "attr", "dim", "req", "rel", "relEnt"] as const;
export type ColumnKey = (typeof COLUMN_ORDER)[number];

export const COLUMN_LABELS: Readonly<Record<ColumnKey, string>> = {
  ws: "Workspace",
  system: "System",
  table: "Source table",
  col: "Source column",
  map: "Mapping",
  concept: "Concept",
  entity: "Entity",
  attr: "Attribute",
  dim: "Dimensional attribute",
  req: "Requirement or rule",
  rel: "Relationship",
  relEnt: "Related entity",
};

/** The "Columns" pop-over's labels (the prototype's `LPICK`). */
export const PICK_LABELS: Readonly<Record<PickKey, string>> = { ...COLUMN_LABELS, req: "Requirements and rules", rel: "Relationships" };

/** The quick picks (S41-02; no dimensional pick). */
export const QUICK_PICKS: readonly { readonly label: string; readonly columns: readonly PickKey[] }[] = [
  { label: "Model → requirements", columns: ["entity", "attr", "req"] },
  { label: "Source → model", columns: ["table", "col", "map", "entity", "attr"] },
  { label: "Full path", columns: ["table", "col", "map", "entity", "attr", "req"] },
  { label: "Entities and relationships", columns: ["entity", "rel"] },
  { label: "Requirements → sources", columns: ["req", "attr", "col"] },
];

/**
 * Show's ticks (S41-02, correction 3): data types, statuses, classifications; "Only rows with a gap" is apart. Slice 45
 * (S45-04, Q-C a): the catalog's tags and the effective owner and steward, each per ticked column, off by default.
 */
export const SHOW_KEYS = ["types", "status", "classes", "tags", "people"] as const;
export type ShowKey = (typeof SHOW_KEYS)[number];
export const SHOW_LABELS: Readonly<Record<ShowKey, string>> = { types: "Data types", status: "Statuses", classes: "Classifications", tags: "Tags", people: "Owner and steward" };

/** Slice 45: the columns whose items have Responsibility (a concept and a relationship have none, R5 a). */
export const PEOPLE_COLUMNS: ReadonlySet<ColumnKey> = new Set(["system", "table", "col", "map", "entity", "attr", "dim", "req", "relEnt"]);
/** Slice 45: the columns whose items may have a catalog entry (every item column). */
export const TAG_COLUMNS: ReadonlySet<ColumnKey> = new Set(["system", "table", "col", "map", "concept", "entity", "attr", "dim", "req", "rel", "relEnt"]);

/** "Owner: {name} · Steward: {name}", the parts set; empty when neither is. */
export const peopleText = (owner: string | null, steward: string | null): string => [owner ? `Owner: ${owner}` : "", steward ? `Steward: ${steward}` : ""].filter(Boolean).join(" · ");
export const GAPS_LABEL = "Only rows with a gap";
/** Its tooltip (Łukasz, step 2's deviation 7). */
export const GAPS_TITLE = "A missing source table, column, mapping, entity or attribute.";

/**
 * Łukasz, step 2's deviation 7: a gap is a break in the chain from the source to the model. Only these columns make a
 * gap when ticked and empty; a requirement, a concept, a relationship, a related entity, a dimensional attribute and the
 * workspace never do (uncovered attributes are slice 40's "Has no requirement" condition).
 */
export const GAP_COLUMNS: ReadonlySet<ColumnKey> = new Set(["table", "col", "map", "entity", "attr"]);

/** Correction 8: the tab opened by itself. */
export const DEFAULT_COLUMNS: readonly PickKey[] = QUICK_PICKS[0]!.columns;
export const DEFAULT_SHOW: readonly ShowKey[] = ["status"];

/** Correction 7 (the prototype's `LFOR`): the columns a start from an item of each kind ticks; InfoCube's kinds as slice 40's C5. */
const LAYERS_FOR: Readonly<Record<string, readonly PickKey[]>> = {
  relationship: ["entity", "rel"],
  entity: ["table", "col", "map", "attr", "req"],
  concept: ["concept", "entity", "attr", "req"],
  attribute: ["table", "col", "map", "attr", "req"],
  source_column: ["table", "col", "map", "entity", "attr", "req"],
  source_table: ["table", "col", "map", "entity", "attr"],
  // slice 42 (S42-01): a system's paths are its tables'
  source_system: ["system", "table", "col", "map", "entity", "attr"],
  mapping: ["table", "col", "map", "entity", "attr", "req"],
  requirement: ["req", "entity", "attr", "col"],
  fact: ["table", "col", "map", "attr", "dim", "req"],
  dimension: ["table", "col", "map", "attr", "dim", "req"],
  measure: ["table", "col", "map", "attr", "dim", "req"],
  key: ["table", "col", "map", "attr", "dim", "req"],
  cube_mapping: ["table", "col", "map", "entity", "attr", "dim", "req"],
};

/** Whether a table can start from an item of this kind (a classification or a stereotype has no Lineage). */
export const startsTable = (kind: string): boolean => kind in LAYERS_FOR;

/** A drawer layer's column (correction 6): the "+{n} more" clicked ticks its own column too. */
const LAYER_COLUMN: Readonly<Record<string, PickKey>> = {
  tables: "table",
  columns: "col",
  attributes: "attr",
  entities: "entity",
  dimensional: "dim",
  requirements: "req",
  fed: "attr",
  calculated: "attr",
  relationships: "rel",
};

/** The columns a start from an item ticks, with the layer whose "+{n} more" was clicked (none for "Open as a table"). */
export function columnsFor(kind: string, layer?: string): PickKey[] {
  const on = new Set<PickKey>(LAYERS_FOR[kind] ?? DEFAULT_COLUMNS);
  const extra = layer ? LAYER_COLUMN[layer] : undefined;
  if (extra) on.add(extra);
  return PICKABLE.filter((k) => on.has(k));
}

/** A drawer layer whose "+{n} more" opens the table (correction 6: Canvases and Documents stay a text). */
export const opensTable = (layer: string): boolean => layer in LAYER_COLUMN;

// ---- the input ----

/** One workspace in scope: its snapshot and its lineage (`catalogLineage`, built once per request). */
export interface TableWorkspace {
  readonly snapshot: WorkspaceSnapshot<ModuleTable>;
  readonly index: LineageIndex;
  readonly requirements: RequirementIndex;
  readonly target: (item: CatalogItem) => LineageTarget | null;
  readonly ref: (node: LineageNode) => CatalogRef | null;
  /** Slice 45 (S45-04): a cell's item with its tags and people, as the catalog builds it (absent: none shown). */
  readonly item?: (ref: CatalogRef) => Pick<CatalogItem, "tags" | "people"> | undefined;
}

export type TableStart = { readonly kind: "scope" } | { readonly kind: "items"; readonly items: readonly CatalogItem[] };

export interface TableSort {
  readonly column: ColumnKey;
  readonly dir: 1 | -1;
}

export interface TableInput {
  readonly workspaces: readonly TableWorkspace[];
  readonly start: TableStart;
  readonly columns: readonly PickKey[];
  readonly show: readonly ShowKey[];
  readonly gapsOnly: boolean;
  /** "Related to": an entity of a workspace in scope (correction 10). */
  readonly relatedTo: { readonly workspaceId: Uuid; readonly entityId: Uuid } | null;
  /** "Filter the rows": every word in some cell, case and accents folded. */
  readonly filter: string;
  readonly sort: TableSort | null;
}

// ---- the output ----

/** What an export writes for a cell besides its text (S41-03, S41-04: Show's details as columns of their own). */
export interface CellDetails {
  readonly type?: string;
  readonly status?: string;
  readonly classes?: string;
  readonly rule?: string;
  readonly kind?: string;
  readonly cardinality?: string;
  /** Slice 45: the item's tags ("#A, #B"), its effective owner and steward. */
  readonly tags?: string;
  readonly owner?: string;
  readonly steward?: string;
}

export interface TableCell {
  /** Empty: a gap, unless `na`. */
  readonly text: string;
  /** Not a gap although empty (a whole-entity requirement's source cells). */
  readonly na?: true;
  /** A small line under the text: a type, a status, "from {input}", the cardinalities. */
  readonly sub?: string;
  /** The item it opens in the drawer. */
  readonly ref?: CatalogRef;
  /** The physical names in mono. */
  readonly mono?: true;
  /** "(whole entity)". */
  readonly muted?: true;
  /** A tooltip: a mapping's or a calculation's rule. */
  readonly title?: string;
  /** A data quality rule ("DQ" before it). */
  readonly dq?: true;
  /** The classifications or the attribute's marks, with Classifications ticked. */
  readonly marks?: readonly string[];
  /** Slice 45: the item's tags, with Tags ticked. */
  readonly tags?: readonly string[];
  /** Slice 45: "Owner: … · Steward: …", with Owner and steward ticked. */
  readonly people?: string;
  readonly details?: CellDetails;
}

export interface TableRow {
  readonly key: string;
  readonly workspaceId: Uuid;
  readonly gap: boolean;
  readonly cells: readonly TableCell[];
}

export interface TableRows {
  readonly columns: readonly ColumnKey[];
  /** Every row, filtered and sorted (the exports' rows). */
  readonly rows: readonly TableRow[];
  /** Rows with a gap among every row (before "Only rows with a gap"). */
  readonly gaps: number;
  /** Whether InfoCube is on in a workspace in scope (the Dimensional attribute column is offered). */
  readonly infocube: boolean;
}

// ---- the paths ----

const WHOLE = "(whole entity)";
const card = (min: number, max: string) => (String(min) === max ? max : `${min}..${max === "n" ? "N" : max}`);
const MAPPING_STATUS: Readonly<Record<string, string>> = { draft: "Draft", review: "In review", approved: "Approved" };

/** The nodes a start keeps in one workspace (C1); null: every path. */
interface Seed {
  readonly entities: Set<Uuid>;
  readonly attributes: Set<Uuid>;
  readonly columns: Set<Uuid>;
  readonly requirements: Set<Uuid>;
  /** A relationship as the start: its own only. */
  readonly relationships: Set<Uuid> | null;
}

function seedOf(w: TableWorkspace, items: readonly CatalogItem[]): Seed {
  const l = w.requirements.lookup;
  const s: Seed = { entities: new Set(), attributes: new Set(), columns: new Set(), requirements: new Set(), relationships: null };
  let relationships: Set<Uuid> | null = null;
  let other = false;
  for (const item of items) {
    const t = w.target(item);
    const lineage = t && w.index.lineageOf(t);
    if (!t || !lineage) continue;
    for (const id of lineage.entities) s.entities.add(id);
    for (const id of [...lineage.attributes, ...lineage.dimensional]) s.attributes.add(id);
    for (const id of lineage.columns) s.columns.add(id);
    for (const id of lineage.requirements) s.requirements.add(id);
    // C1: an entity's, a concept's, a table's (slice 42: a system's) own untouched attributes and columns are gap rows
    const own = t.kind === "entity" ? [t.id] : t.kind === "concept" ? w.snapshot.model.entities.filter((e) => e.deleted_at === null && e.concept_id === t.id).map((e) => e.id) : [];
    for (const e of own) {
      s.entities.add(e);
      for (const a of l.attributesOf.get(e) ?? []) s.attributes.add(a.id);
    }
    if (t.kind === "source_table") for (const c of l.columnsOf.get(t.id) ?? []) s.columns.add(c.id);
    // slice 42: a system's tables' untouched columns too
    if (t.kind === "source_system") for (const table of lineage.tables) for (const c of l.columnsOf.get(table) ?? []) s.columns.add(c.id);
    if (t.kind === "relationship") (relationships ??= new Set()).add(t.id);
    else other = true;
  }
  return { ...s, relationships: other ? null : relationships };
}

interface PathParts {
  entity?: Entity;
  attribute?: Attribute;
  whole?: boolean;
  column?: SourceColumn;
  mappingId?: Uuid;
  /** C2: the input whose path a calculated attribute's row takes. */
  calcInput?: Uuid;
  dim?: Uuid;
  /** C4: a fact's or a dimension's whole-entity requirement. */
  dimWhole?: Uuid;
  requirement?: Uuid;
  relationship?: Relationship;
}

/** One workspace's rows over the shown columns (before the filter, the gaps and the sort), each set of cells once. */
function workspaceRows(w: TableWorkspace, input: TableInput, columns: readonly ColumnKey[], seed: Seed | null): TableRow[] {
  const { snapshot } = w;
  const m = snapshot.model;
  const l = w.requirements.lookup;
  const on = new Set<ColumnKey>(columns);
  const show = new Set(input.show);
  const infocube = snapshot.workspace.infocube;
  const entities = new Map(m.entities.map((e) => [e.id, e]));
  const concepts = new Map(m.concepts.map((c) => [c.id, c]));
  const tables = new Map(m.sourceTables.map((t) => [t.id, t]));
  const systems = new Map(m.sourceSystems.map((s) => [s.id, s.name]));
  const requirements = w.requirements.byId;
  const classNames = new Map(m.classifications.filter((c) => c.deleted_at === null).map((c) => [c.id, c.name]));
  const classesOf = new Map<Uuid, string[]>();
  for (const k of m.classificationLinks) {
    const name = k.deleted_at === null ? classNames.get(k.classification_id) : undefined;
    const at = k.source_column_id ?? k.source_table_id;
    if (name && at) (classesOf.get(at) ?? classesOf.set(at, []).get(at)!).push(name);
  }
  // C3: the requirements linked to a column or a table directly (D-31's table and column links, `scopeOfLinks`)
  const sourceReqs = new Map<Uuid, Uuid[]>();
  for (const r of w.requirements.requirements)
    for (const k of w.requirements.linksOf(r.id)) {
      const at = k.source_column_id ?? (k.entity_id || k.attribute_id || k.mapping_id ? null : k.source_table_id);
      if (at && (l.column.has(at) || l.tables.has(at))) (sourceReqs.get(at) ?? sourceReqs.set(at, []).get(at)!).push(r.id);
    }
  const logicalRelationships = m.relationships.filter((r) => r.deleted_at === null && entities.get(r.from_entity_id)?.model_level === "logical" && l.entities.has(r.from_entity_id) && l.entities.has(r.to_entity_id));
  const relationshipsOf = (e: Uuid) => logicalRelationships.filter((r) => r.from_entity_id === e || r.to_entity_id === e);
  const keepReq = (r: Uuid) => !seed || seed.requirements.has(r);
  const keepAttr = (a: Uuid) => !seed || seed.attributes.has(a);
  const keepCol = (c: Uuid) => !seed || seed.columns.has(c);
  const related = input.relatedTo && input.relatedTo.workspaceId === snapshot.workspace.id ? input.relatedTo.entityId : null;
  const near = related ? new Set([related, ...relationshipsOf(related).map((r) => (r.from_entity_id === related ? r.to_entity_id : r.from_entity_id))]) : null;
  const one = <T,>(xs: readonly T[]): (T | undefined)[] => (xs.length ? [...xs] : [undefined]);

  // the calculations' reverse among dimensional attributes (a feed's target calculated on, C4)
  const dimUsers = new Map<Uuid, Uuid[]>();
  for (const id of l.attribute.keys())
    if (l.isDimensional(id)) for (const input of l.calculationInputs(id)) if (l.isDimensional(input)) (dimUsers.get(input) ?? dimUsers.set(input, []).get(input)!).push(id);
  const dimsOf = (a: Uuid): Uuid[] => {
    const out: Uuid[] = [];
    const visit = (d: Uuid) => {
      if (out.includes(d)) return;
      out.push(d);
      for (const u of dimUsers.get(d) ?? []) visit(u);
    };
    for (const f of w.index.feedsReading(a)) visit(f.target);
    return out.filter(keepAttr);
  };
  /** C2: an attribute's source paths, a calculated one through its inputs, recursively. */
  const sourcesOf = (a: Uuid, seen: Set<Uuid> = new Set()): { column: SourceColumn; mappingId: Uuid; calcInput?: Uuid }[] => {
    if (seen.has(a)) return [];
    seen.add(a);
    const out: { column: SourceColumn; mappingId: Uuid; calcInput?: Uuid }[] = [];
    for (const x of l.mappingsOfAttribute.get(a) ?? []) for (const c of l.inputsOf.get(x.id) ?? []) out.push({ column: c, mappingId: x.id });
    for (const i of l.calculationInputs(a)) for (const p of sourcesOf(i, seen)) out.push({ ...p, calcInput: p.calcInput ?? i });
    return out.filter((p) => keepCol(p.column.id));
  };

  const cellOf = (k: ColumnKey, p: PathParts): TableCell => {
    const column = p.column;
    const table = column ? tables.get(column.source_table_id) : undefined;
    if ((p.whole || p.dimWhole) && (k === "system" || k === "table" || k === "col" || k === "map")) return { text: "", na: true };
    if (p.dimWhole && (k === "concept" || k === "entity" || k === "attr")) return { text: "", na: true };
    switch (k) {
      case "ws":
        return { text: snapshot.workspace.name };
      case "system":
        // slice 42: a system is an item, its cell opens it
        return table ? { text: systems.get(table.source_system_id) ?? "", ref: { kind: "source_system", id: table.source_system_id } } : { text: "" };
      case "table": {
        if (!table) return { text: "" };
        const classes = classesOf.get(table.id) ?? [];
        return { text: table.name, mono: true, ref: { kind: "source_table", id: table.id }, ...(show.has("classes") && classes.length ? { marks: classes } : {}), details: { classes: classes.join(", ") } };
      }
      case "col": {
        if (!column || !table) return { text: "" };
        const classes = classesOf.get(column.id) ?? [];
        return {
          text: on.has("table") ? column.name : `${table.name}.${column.name}`,
          mono: true,
          ref: { kind: "source_column", id: column.id },
          ...(show.has("types") && column.data_type ? { sub: column.data_type } : {}),
          ...(show.has("classes") && classes.length ? { marks: classes } : {}),
          details: { type: column.data_type, classes: classes.join(", ") },
        };
      }
      case "map": {
        const x = p.mappingId ? l.mapping.get(p.mappingId) : undefined;
        if (!x) return { text: "" };
        const status = MAPPING_STATUS[x.status] ?? x.status;
        if (p.calcInput) {
          const calc = p.attribute ? l.attribute.get(p.attribute.id) : undefined;
          const from = l.attribute.get(p.calcInput)?.name ?? "";
          return {
            text: "Calculation",
            sub: `from ${from}${show.has("status") ? ` · ${status}` : ""}`,
            ref: { kind: "mapping", id: x.id },
            ...(calc?.calc_rule ? { title: calc.calc_rule } : {}),
            details: { status, rule: calc?.calc_rule ?? "" },
          };
        }
        return {
          text: x.kind === "transform" ? "Transformation" : "Direct copy",
          ref: { kind: "mapping", id: x.id },
          ...(x.rule_expression ? { title: x.rule_expression } : {}),
          ...(show.has("status") ? { sub: status } : {}),
          details: { status, rule: x.rule_expression ?? "" },
        };
      }
      case "concept": {
        const c = p.entity ? concepts.get(p.entity.concept_id) : undefined;
        return c ? { text: c.name, ref: { kind: "concept", id: c.id } } : { text: "" };
      }
      case "entity":
        return p.entity ? { text: p.entity.name, ref: w.ref({ kind: "entity", id: p.entity.id }) ?? undefined } : { text: "" };
      case "attr": {
        if (p.whole) return { text: WHOLE, muted: true };
        const a = p.attribute;
        if (!a) return { text: "" };
        const marks = [...(a.is_pii ? ["Personal data"] : []), ...(a.is_primary_key ? ["PK"] : []), ...(a.is_foreign_key ? ["FK"] : [])];
        const type = formatAttributeType(a);
        return {
          text: on.has("entity") ? a.name : `${p.entity?.name ?? ""}.${a.name}`,
          ref: w.ref({ kind: "attribute", id: a.id }) ?? undefined,
          ...(show.has("types") ? { sub: type } : {}),
          ...(show.has("classes") && marks.length ? { marks } : {}),
          details: { type, classes: marks.join(", ") },
        };
      }
      case "dim": {
        if (p.dimWhole) {
          const e = entities.get(p.dimWhole);
          return { text: `${e?.name ?? ""} ${WHOLE}`, muted: true, ref: w.ref({ kind: "entity", id: p.dimWhole }) ?? undefined };
        }
        const d = p.dim ? l.attribute.get(p.dim) : undefined;
        if (!d) return { text: "" };
        const feed = p.attribute ? w.index.feedsReading(p.attribute.id).find((f) => f.target === d.id) : undefined;
        const status = feed ? l.feedsOf(d.id).find((f) => f.id === feed.feedId)?.status : undefined;
        const statusText = status ? MAPPING_STATUS[status] ?? status : "";
        return {
          text: `${entities.get(d.entity_id)?.name ?? ""}.${d.name}`,
          ref: w.ref({ kind: "attribute", id: d.id }) ?? undefined,
          ...(show.has("status") && statusText ? { sub: statusText } : {}),
          details: { type: formatAttributeType(d), status: statusText },
        };
      }
      case "req": {
        const r = p.requirement ? requirements.get(p.requirement) : undefined;
        if (!r) return { text: "" };
        const status = STATUS_NAMES[r.status] ?? r.status;
        return {
          text: `${r.key} ${r.name}`,
          ref: { kind: "requirement", id: r.id },
          ...(r.kind === "dq_rule" ? { dq: true as const } : {}),
          ...(show.has("status") ? { sub: status } : {}),
          details: { status, kind: KIND_NAMES[r.kind] ?? r.kind },
        };
      }
      case "rel": {
        const r = p.relationship;
        if (!r || !p.entity) return { text: "" };
        const out = r.from_entity_id === p.entity.id;
        const cardinality = out ? `${card(r.from_min, r.from_max)} : ${card(r.to_min, r.to_max)}` : `${card(r.to_min, r.to_max)} : ${card(r.from_min, r.from_max)}`;
        return { text: out ? `${r.label || "relates to"} →` : `← ${r.label || "relates to"}`, sub: cardinality, ref: { kind: "relationship", id: r.id }, details: { cardinality } };
      }
      case "relEnt": {
        const r = p.relationship;
        if (!r || !p.entity) return { text: "" };
        const other = entities.get(r.from_entity_id === p.entity.id ? r.to_entity_id : r.from_entity_id);
        return other ? { text: other.name, ref: w.ref({ kind: "entity", id: other.id }) ?? undefined } : { text: "" };
      }
    }
  };

  /** Slice 45 (S45-04): a cell's item's tags and people, on the screen with their tick, in the exports' details always. */
  const withCatalog = (k: ColumnKey, c: TableCell): TableCell => {
    const it = c.ref && w.item?.(c.ref);
    if (!it) return c;
    const tags = TAG_COLUMNS.has(k) ? (it.tags ?? []) : [];
    const people = PEOPLE_COLUMNS.has(k) ? it.people : undefined;
    const text = people ? peopleText(people.owner, people.steward) : "";
    return {
      ...c,
      ...(show.has("tags") && tags.length ? { tags } : {}),
      ...(show.has("people") && text ? { people: text } : {}),
      details: { ...c.details, tags: tags.map((t) => `#${t}`).join(", "), owner: people?.owner ?? "", steward: people?.steward ?? "" },
    };
  };

  const seen = new Set<string>();
  const rows: TableRow[] = [];
  const push = (p: PathParts) => {
    // step 6 (ui:check by eye): an empty cell of a column that makes no gap (a requirement, a concept, a relationship…)
    // is no gap either: drawn blank, empty in the exports, never "–"
    const cells = columns.map((k) => {
      const c = withCatalog(k, cellOf(k, p));
      return !c.text && !c.na && !GAP_COLUMNS.has(k) ? { ...c, na: true as const } : c;
    });
    if (cells.every((c) => !c.text)) return;
    // a cell's item and its text: a dimension attribute opens its dimension (C3), so the item alone would merge rows
    const key = `${snapshot.workspace.id}¦${cells.map((c) => (c.ref ? `${c.ref.kind}:${c.ref.id}:${c.text}` : c.text)).join("¦")}`;
    if (seen.has(key)) return;
    seen.add(key);
    const gap = columns.some((k, i) => GAP_COLUMNS.has(k) && !cells[i]!.text && !cells[i]!.na);
    rows.push({ key, workspaceId: snapshot.workspace.id, gap, cells });
  };

  const sources = on.has("system") || on.has("table") || on.has("col") || on.has("map");
  const dims = on.has("dim") && infocube;
  const reqs = on.has("req");
  const rels = on.has("rel");
  const reached = new Set<Uuid>();
  for (const e of m.entities) {
    if (e.deleted_at !== null || e.model_level !== "logical" || !l.entities.has(e.id)) continue;
    if (seed && !seed.entities.has(e.id)) continue;
    if (near && !near.has(e.id)) continue;
    const relList = rels
      ? relationshipsOf(e.id).filter((r) => (!related || e.id === related || r.from_entity_id === related || r.to_entity_id === related) && (!seed?.relationships || seed.relationships.has(r.id)))
      : [];
    const relsOf = one(relList);
    let wholeRows = 0;
    if (reqs)
      for (const r of w.index.entityItemRequirements(e.id).filter(keepReq))
        for (const relationship of relsOf) {
          push({ entity: e, whole: true, requirement: r, relationship });
          wholeRows++;
        }
    const attributes = (l.attributesOf.get(e.id) ?? []).filter((a) => keepAttr(a.id));
    if (!attributes.length) {
      if (!wholeRows) for (const relationship of relsOf) push({ entity: e, relationship });
      continue;
    }
    for (const a of attributes) {
      const paths = sources ? one(sourcesOf(a.id)) : [undefined];
      const dimList = dims ? dimsOf(a.id) : [];
      for (const d of dimList) reached.add(d);
      const attributeReqs = reqs ? w.index.requirementsOf({ kind: "attribute", id: a.id }).filter(keepReq) : [];
      for (const path of paths) {
        const viaSource = path && reqs ? [...(sourceReqs.get(path.column.id) ?? []), ...(sourceReqs.get(path.column.source_table_id) ?? [])].filter(keepReq) : [];
        const reqList = one([...new Set([...attributeReqs, ...viaSource])]);
        for (const d of one(dimList)) for (const requirement of reqList) for (const relationship of relsOf) push({ entity: e, attribute: a, column: path?.column, mappingId: path?.mappingId, calcInput: path?.calcInput, dim: d, requirement, relationship });
      }
    }
  }
  if (near) return rows;
  // the workspace's unmapped columns (C1), each with the requirements linked to it or its table (C3)
  if (sources)
    for (const c of l.column.values()) {
      if ((l.mappingsOfColumn.get(c.id)?.length ?? 0) > 0 || !keepCol(c.id)) continue;
      const reqList = reqs ? [...(sourceReqs.get(c.id) ?? []), ...(sourceReqs.get(c.source_table_id) ?? [])].filter(keepReq) : [];
      for (const requirement of one(reqList)) push({ column: c, requirement });
    }
  if (dims) {
    // C4: the dimensional attributes no logical row reaches, and the facts' and dimensions' whole-entity requirements
    for (const e of m.entities) {
      if (e.deleted_at !== null || e.model_level !== "dimensional" || !l.entities.has(e.id)) continue;
      if (seed && !seed.entities.has(e.id) && !(l.attributesOf.get(e.id) ?? []).some((a) => seed.attributes.has(a.id))) continue;
      if (reqs) for (const r of w.index.entityItemRequirements(e.id).filter(keepReq)) push({ dimWhole: e.id, requirement: r });
      for (const a of l.attributesOf.get(e.id) ?? []) {
        if (reached.has(a.id) || !keepAttr(a.id)) continue;
        const reqList = reqs ? w.index.requirementsOf({ kind: "attribute", id: a.id }).filter(keepReq) : [];
        for (const requirement of one(reqList)) push({ dim: a.id, requirement });
      }
    }
  }
  // C3: the requirements traced to nothing
  if (reqs)
    for (const r of w.requirements.requirements) {
      const s = w.requirements.scope(r.id);
      if (s.entities.size || s.attributes.size || s.mappings.size || s.tables.size || s.columns.size || !keepReq(r.id)) continue;
      push({ requirement: r.id });
    }
  return rows;
}

/**
 * The columns a row may show: the ticked ones in their order, the workspace with more than one in scope (dropped again
 * when the rows come from one workspace only, `lineageTableRows`), the related entity with the relationship.
 */
export function shownColumns(picked: readonly PickKey[], workspaces: number, infocube: boolean): ColumnKey[] {
  const on = new Set<string>(picked);
  return COLUMN_ORDER.filter((k) => (k === "ws" ? workspaces > 1 && picked.length > 0 : k === "relEnt" ? on.has("rel") : k === "dim" ? on.has("dim") && infocube : on.has(k)));
}

const cellWords = (c: TableCell) => foldText(`${c.text} ${c.sub ?? ""}`);

/** S41-01, S41-02: every row of the table, filtered and sorted; the exports read all of them, the page the first 500. */
export function lineageTableRows(input: TableInput): TableRows {
  const infocube = input.workspaces.some((w) => w.snapshot.workspace.infocube);
  const columns = shownColumns(input.columns, input.workspaces.length, infocube);
  if (!input.columns.length) return { columns, rows: [], gaps: 0, infocube };
  const all: TableRow[] = [];
  for (const w of input.workspaces) {
    if (input.relatedTo && input.relatedTo.workspaceId !== w.snapshot.workspace.id) continue;
    const seed = input.start.kind === "scope" ? null : seedOf(w, input.start.items.filter((i) => i.workspaceId === w.snapshot.workspace.id));
    if (seed && !seed.entities.size && !seed.columns.size && !seed.requirements.size && !seed.attributes.size) continue;
    all.push(...workspaceRows(w, input, columns, seed));
  }
  const words = foldedWords(input.filter);
  const filtered = words.length ? all.filter((r) => words.every((word) => r.cells.some((c) => cellWords(c).includes(word)))) : all;
  const gaps = filtered.filter((r) => r.gap).length;
  const rows = input.gapsOnly ? filtered.filter((r) => r.gap) : filtered;
  const at = input.sort ? columns.indexOf(input.sort.column) : -1;
  if (input.sort && at >= 0) {
    const dir = input.sort.dir;
    rows.sort((a, b) => {
      const x = a.cells[at]!.text, y = b.cells[at]!.text;
      if (!x || !y) return (x ? 0 : 1) - (y ? 0 : 1);
      return x.localeCompare(y, "en", { numeric: true, sensitivity: "base" }) * dir;
    });
  }
  // Łukasz, step 3's deviation 1: the Workspace column only while the rows span more than one workspace
  if (columns[0] === "ws" && new Set(rows.map((r) => r.workspaceId)).size <= 1)
    return { columns: columns.slice(1), rows: rows.map((r) => ({ ...r, cells: r.cells.slice(1) })), gaps, infocube };
  return { columns, rows, gaps, infocube };
}

// ---- the page's view (S41-01: the first 500, grouping) ----

/** How many rows the page draws (Claude's technical call, quoted at the closing); the exports carry every row. */
export const TABLE_LIMIT = 500;
const GROUPED: ReadonlySet<ColumnKey> = new Set(["ws", "system", "table", "concept", "entity"]);

export interface TableRowView extends TableRow {
  /** While unsorted: a cell whose value and every value to its left repeat the row above (a leading column, left blank). */
  readonly repeat: readonly boolean[];
  /** While unsorted: the first column's value changed (a line between groups). */
  readonly groupStart: boolean;
}

/** The first `limit` rows with their grouping (the prototype's `rep` and `pf-grp`), only while unsorted. */
export function tableRowsView(t: TableRows, sorted: boolean, limit = TABLE_LIMIT): TableRowView[] {
  const shown = t.rows.slice(0, limit);
  return shown.map((row, i) => {
    const prev = i > 0 ? shown[i - 1] : undefined;
    const same = (j: number) => !!prev && prev.workspaceId === row.workspaceId && prev.cells[j]!.text === row.cells[j]!.text;
    const repeat = row.cells.map((c, j) => !sorted && !!c.text && GROUPED.has(t.columns[j]!) && row.cells.slice(0, j + 1).every((_, k) => same(k)));
    const groupStart = !sorted && i > 0 && t.columns[0] !== "ws" && !same(0);
    return { ...row, repeat, groupStart };
  });
}

/** "{n} rows · {m} with a gap · one row per path over the ticked columns" (the prototype's `pf-sum`). */
export function tableSummary(rows: number, gaps: number, gapsOnly: boolean): string {
  const n = `${rows.toLocaleString("en")} ${rows === 1 ? "row" : "rows"}`;
  const shown = rows > TABLE_LIMIT ? `, the first ${TABLE_LIMIT.toLocaleString("en")} shown` : "";
  const g = gaps && !gapsOnly ? ` · ${gaps.toLocaleString("en")} with a gap` : "";
  return `${n}${shown}${g} · one row per path over the ticked columns`;
}

export const NO_COLUMNS = { title: "Pick at least one column", text: "Tick the layers you need, or start from a quick pick." } as const;
export const NO_ROWS = {
  title: "No rows",
  gaps: "No gaps here: every row has all its columns.",
  other: "Nothing in the scope matches. Start from something else, or widen the scope.",
} as const;
