// Lineage and impact (slice 40, S40-01, S40-02, S40-05; acceptance C1, C2, § 2.4, § 2.5, § 3): one function in
// InfoMapper's domain that answers, for an item of one workspace, every layer its paths touch (lineage, both ways) and
// what depends on it (impact, downstream only). Model objects only: the canvases and the documents are the catalog's to
// add (§ 2.2), and InfoCube's dimensional mappings reach it as the requirement index's feeds (Q3), never by name.
//
// - **The paths** (C2): along mappings (column → attribute), calculation inputs (input → calculated attribute) and
//   feeds (logical attribute → dimensional attribute), to their ends in both directions. Every status counts. Upstream
//   of an attribute: its mappings' columns and tables, its calculation's inputs and its feeds' inputs, recursively;
//   downstream: the attributes calculated from it and the dimensional attributes it feeds, recursively. A path goes
//   through the item: an attribute reached downstream does not bring its other inputs.
// - **The requirements** (C1): a requirement concerns an item when its scope (D-31, D-70, D-73; `scopeOfLinks`) holds
//   it by Focus's rule (`lit.ts`' `containsTest`: an entity, attribute, table or column in it; a mapping in it or its
//   attribute; a relationship with either entity), or when the item is a column or a table that a mapping (any status)
//   reads into a scope attribute. The same scope Traceability's rows read, so the two never disagree (Q2). Coverage is
//   not a filter. The reverse of every scope is built once, so no question scans the requirements.
// - **Impact's requirements** (§ 2.4): those that concern the item or an affected attribute, and those with an affected
//   entity as an item (D-31: an entity item's coverage follows its attributes).
// - **A source system** (slice 42, S42-01): the union of its live tables, as a concept is of its entities: its lineage,
//   impact and requirements are its tables' together, its systems itself. No rule of its own.
// - **Steps** (slice 64, «Add context…», D-T2): the same paths walked one direction at a time from an entity or a source
//   table, each card reached with its distance in hops between cards: a mapping (table → logical entity) and a feed
//   (logical entity → fact or dimension) are one step each; a calculation inside an entity is none. One step stops at
//   distance 1. Up and down from one start together reach exactly `lineageOf`'s entities and tables.
// - **Paths** (slice 65): the same walk and the same distances, with the rows: an attribute or a column may be the start,
//   and the attributes, columns, mappings and feeds reached are named too, as far as a depth. An attribute's or a column's
//   distance is its card's hops along that path, so a calculation's inputs inside the start's entity are at distance 0.

import type { Uuid } from "../ids";
import type { Entity, Relationship, SourceSystem, SourceTable } from "../types";
import type { RequirementIndex } from "./requirement-index";
import type { AttributeFeed } from "./requirements";

export type LineageKind = "entity" | "attribute" | "source_system" | "source_table" | "source_column" | "mapping" | "feed" | "relationship" | "concept" | "requirement";

/** An item of the model: a fact or a dimension is an entity, a measure or a key an attribute, a dimensional mapping a feed. */
export interface LineageTarget {
  readonly kind: LineageKind;
  readonly id: Uuid;
}

/** Every layer an item's paths touch, each in the model's order. */
export interface Lineage {
  readonly tables: readonly Uuid[];
  readonly columns: readonly Uuid[];
  /** Logical attributes, calculated ones included (C2: ordinary attributes here). */
  readonly attributes: readonly Uuid[];
  /** Entities of both levels. */
  readonly entities: readonly Uuid[];
  /** Attributes of facts and dimensions. */
  readonly dimensional: readonly Uuid[];
  /** C1; for a requirement, itself. */
  readonly requirements: readonly Uuid[];
  /** The links followed (no layer of their own): mappings and feeds. */
  readonly mappings: readonly Uuid[];
  readonly feeds: readonly Uuid[];
  /** The item itself as layer keys (`attribute:{id}`, `entity:{id}`, …): what the drawer highlights. */
  readonly self: ReadonlySet<string>;
  /** Whether a mapping, a calculation, a feed or a requirement touches it (§ 2.5); false: "Nothing feeds or uses it yet." */
  readonly touched: boolean;
}

/** What depends on an item, downstream only, each in the model's order. */
export interface Impact {
  /** The attributes its mappings fill (a column's, a table's, a mapping's). */
  readonly attributes: readonly Uuid[];
  /** Logical attributes calculated from what it affects, at any depth. */
  readonly calculated: readonly Uuid[];
  /** Attributes of facts and dimensions it feeds or a calculation of theirs reads, at any depth. */
  readonly dimensional: readonly Uuid[];
  /** The affected attributes' entities, the item's own left out; a concept's entities. */
  readonly entities: readonly Uuid[];
  /** An entity's relationships. */
  readonly relationships: readonly Uuid[];
  readonly requirements: readonly Uuid[];
}

export interface LineageIndex {
  /** Null for an item the model does not have (deleted, or of another workspace). */
  lineageOf: (target: LineageTarget) => Lineage | null;
  /** Null for a requirement, a relationship and an unknown item (no Impact section). */
  impactOf: (target: LineageTarget) => Impact | null;
  /** C1: the requirements that concern the item, in the index's order; none for a requirement. */
  requirementsOf: (target: LineageTarget) => readonly Uuid[];
  /** The source systems its lineage reads, in the tables' order (a table's or a column's own); none for a concept, relationship or requirement. */
  systemsOf: (target: LineageTarget) => readonly Uuid[];
  /**
   * Slice 41 (correction 1): the feeds that read a logical attribute, each with the dimensional attribute it fills, in the
   * feeds' order; none for an unknown attribute. The reverse the walks already use, not a rule of its own.
   */
  feedsReading: (attributeId: Uuid) => readonly LineageFeed[];
  /** Slice 41 (correction 1, C3): the requirements with this entity as an item (D-31), in the index's order. */
  entityItemRequirements: (entityId: Uuid) => readonly Uuid[];
  /**
   * Slice 64 (D-T2): the cards an entity's or a source table's paths reach in one direction, each with its distance (1, 2,
   * …), nearest first, then in the model's order; the start itself is left out. `oneStep`: distance 1 only. Null for an
   * unknown start.
   */
  stepsOf: (start: StepStart, direction: StepDirection, options?: { oneStep?: boolean }) => LineageSteps | null;
  /**
   * Slice 65: what a start's paths reach in one direction, rows and links too, each with its distance (`stepsOf`'s rule),
   * nearest first, then in the model's order; `depth`: this distance at most, absent: to the ends. Null for an unknown
   * start.
   */
  pathsOf: (start: PathStart, direction: StepDirection, options?: { depth?: number }) => LineagePaths | null;
}

/** Where a path starts (slice 65): a card (`StepStart`), or a row of one. */
export interface PathStart {
  readonly kind: "entity" | "attribute" | "source_table" | "source_column";
  readonly id: Uuid;
}
/** Slice 65: what the paths reach. The start itself, its own card and a starting card's own rows are left out. */
export interface LineagePaths extends LineageSteps {
  /** Attributes of both levels; at distance 0, attributes of the start's own entity reached through a calculation. */
  readonly attributes: readonly LineageStep[];
  readonly columns: readonly LineageStep[];
  /** The links followed, each at the distance of the end it leads to. */
  readonly mappings: readonly LineageStep[];
  readonly feeds: readonly LineageStep[];
}

/** Where «Add context…» starts: an entity of either level or a source table. */
export interface StepStart {
  readonly kind: "entity" | "source_table";
  readonly id: Uuid;
}
/** Up: towards the sources; down: towards what it feeds. */
export type StepDirection = "up" | "down";
/** A card reached, with its distance from the start in hops between cards. */
export interface LineageStep {
  readonly id: Uuid;
  readonly distance: number;
}
export interface LineageSteps {
  /** Entities of both levels. */
  readonly entities: readonly LineageStep[];
  readonly tables: readonly LineageStep[];
}

/** A feed (a dimensional mapping) as the lineage table reads it: its id and the dimensional attribute it fills. */
export interface LineageFeed {
  readonly feedId: Uuid;
  readonly target: Uuid;
}

/** What the index reads besides the requirement index (whose lookup holds the attributes, mappings, columns and feeds). */
export interface LineageModel {
  readonly entities: readonly Pick<Entity, "id" | "concept_id" | "deleted_at">[];
  readonly relationships: readonly Pick<Relationship, "id" | "from_entity_id" | "to_entity_id" | "deleted_at">[];
  readonly sourceTables: readonly Pick<SourceTable, "id" | "source_system_id" | "deleted_at">[];
  /** Slice 42: a system is a target of its own (the union of its tables). */
  readonly sourceSystems: readonly Pick<SourceSystem, "id" | "deleted_at">[];
}

const NONE: readonly Uuid[] = [];
const key = (kind: string, id: Uuid) => `${kind}:${id}`;

/** Ids in the order a map gives them (unknown ones last, as found). */
const ordered = (ids: Iterable<Uuid>, order: ReadonlyMap<Uuid, number>): Uuid[] =>
  [...ids].sort((a, b) => (order.get(a) ?? Number.MAX_SAFE_INTEGER) - (order.get(b) ?? Number.MAX_SAFE_INTEGER));

export function lineageIndex(index: RequirementIndex, model: LineageModel): LineageIndex {
  const l = index.lookup;
  const liveEntities = model.entities.filter((e) => e.deleted_at === null && l.entities.has(e.id));
  const entityOrder = new Map(liveEntities.map((e, i) => [e.id, i]));
  const conceptEntities = new Map<Uuid, Uuid[]>();
  for (const e of liveEntities) (conceptEntities.get(e.concept_id) ?? conceptEntities.set(e.concept_id, []).get(e.concept_id)!).push(e.id);
  const liveTables = model.sourceTables.filter((t) => t.deleted_at === null && l.tables.has(t.id));
  const tableOrder = new Map(liveTables.map((t, i) => [t.id, i]));
  const systemOf = new Map(liveTables.map((t) => [t.id, t.source_system_id]));
  // slice 42: each live system's live tables, in the tables' order
  const systemTables = new Map<Uuid, Uuid[]>(model.sourceSystems.filter((s) => s.deleted_at === null).map((s) => [s.id, []]));
  for (const t of liveTables) systemTables.get(t.source_system_id)?.push(t.id);
  const tablesOfSystem = (id: Uuid): readonly Uuid[] => systemTables.get(id) ?? NONE;
  // columns by their table's order, then their place in it
  const columnOrder = new Map(
    [...l.column.values()]
      .sort((a, b) => (tableOrder.get(a.source_table_id) ?? 0) - (tableOrder.get(b.source_table_id) ?? 0) || a.ordinal - b.ordinal)
      .map((c, i) => [c.id, i]),
  );
  const mappingOrder = new Map([...l.mapping.keys()].map((id, i) => [id, i]));
  const requirementOrder = new Map(index.requirements.map((r, i) => [r.id, i]));
  const relationships = model.relationships.filter((r) => r.deleted_at === null && l.entities.has(r.from_entity_id) && l.entities.has(r.to_entity_id));
  const relationshipOrder = new Map(relationships.map((r, i) => [r.id, i]));

  // the calculations' and the feeds' reverse: who reads an attribute
  const users = new Map<Uuid, Uuid[]>();
  const feedById = new Map<Uuid, { feed: AttributeFeed; target: Uuid }>();
  const feedsReading = new Map<Uuid, { feed: AttributeFeed; target: Uuid }[]>();
  const feedOrder = new Map<Uuid, number>();
  for (const id of l.attribute.keys()) {
    for (const input of l.calculationInputs(id)) (users.get(input) ?? users.set(input, []).get(input)!).push(id);
    for (const feed of l.feedsOf(id)) {
      const f = { feed, target: id };
      feedById.set(feed.id, f);
      feedOrder.set(feed.id, feedOrder.size);
      for (const input of feed.inputs) if (l.attribute.has(input)) (feedsReading.get(input) ?? feedsReading.set(input, []).get(input)!).push(f);
    }
  }
  const entityOf = (attributeId: Uuid) => l.attribute.get(attributeId)?.entity_id;

  // C1: the reverse of every scope, once
  const reach = new Map<string, Set<Uuid>>();
  const entityItemOf = new Map<Uuid, Set<Uuid>>();
  const reached = (k: string, r: Uuid) => (reach.get(k) ?? reach.set(k, new Set()).get(k)!).add(r);
  for (const r of index.requirements) {
    const s = index.scope(r.id);
    for (const id of s.entities) reached(key("entity", id), r.id);
    for (const id of s.tables) reached(key("source_table", id), r.id);
    for (const id of s.columns) reached(key("source_column", id), r.id);
    for (const id of s.mappings) reached(key("mapping", id), r.id);
    for (const id of s.feeds ?? NONE) reached(key("feed", id), r.id);
    for (const id of s.entityItems) (entityItemOf.get(id) ?? entityItemOf.set(id, new Set()).get(id)!).add(r.id);
    for (const a of s.attributes) {
      reached(key("attribute", a), r.id);
      // Focus's rule: a mapping whose attribute is in scope; C1: the columns and tables it reads
      for (const m of l.mappingsOfAttribute.get(a) ?? []) {
        reached(key("mapping", m.id), r.id);
        for (const c of l.inputsOf.get(m.id) ?? []) {
          reached(key("source_column", c.id), r.id);
          reached(key("source_table", c.source_table_id), r.id);
        }
      }
    }
  }
  const reqsOf = (kind: string, id: Uuid): ReadonlySet<Uuid> => reach.get(key(kind, id)) ?? new Set();

  const exists = (t: LineageTarget): boolean => {
    switch (t.kind) {
      case "entity":
        return l.entities.has(t.id);
      case "attribute":
        return l.attribute.has(t.id);
      case "source_system":
        return systemTables.has(t.id);
      case "source_table":
        return l.tables.has(t.id);
      case "source_column":
        return l.column.has(t.id);
      case "mapping":
        return l.mapping.has(t.id);
      case "feed":
        return feedById.has(t.id);
      case "relationship":
        return relationshipOrder.has(t.id);
      case "concept":
        return conceptEntities.has(t.id);
      case "requirement":
        return index.byId.has(t.id);
    }
  };

  const requirementsOf = (t: LineageTarget): readonly Uuid[] => {
    if (!exists(t)) return NONE;
    const out = new Set<Uuid>();
    const add = (kind: string, id: Uuid) => reqsOf(kind, id).forEach((r) => out.add(r));
    if (t.kind === "relationship") {
      const r = relationships.find((x) => x.id === t.id)!;
      add("entity", r.from_entity_id);
      add("entity", r.to_entity_id);
    } else if (t.kind === "concept") for (const e of conceptEntities.get(t.id) ?? NONE) add("entity", e);
    else if (t.kind === "source_system") for (const table of tablesOfSystem(t.id)) add("source_table", table);
    else if (t.kind !== "requirement") add(t.kind, t.id);
    return ordered(out, requirementOrder);
  };

  /** The sets a lineage fills, and the walks along the paths. */
  const walker = () => {
    const tables = new Set<Uuid>();
    const columns = new Set<Uuid>();
    const attributes = new Set<Uuid>();
    const entities = new Set<Uuid>();
    const mappings = new Set<Uuid>();
    const feeds = new Set<Uuid>();
    let calculation = false;
    const addAttribute = (id: Uuid) => {
      attributes.add(id);
      const e = entityOf(id);
      if (e) entities.add(e);
    };
    const addColumn = (id: Uuid) => {
      const c = l.column.get(id);
      if (!c) return;
      columns.add(c.id);
      tables.add(c.source_table_id);
    };
    const addMapping = (id: Uuid) => {
      mappings.add(id);
      for (const c of l.inputsOf.get(id) ?? []) addColumn(c.id);
      const m = l.mapping.get(id);
      if (m && l.attribute.has(m.attribute_id)) addAttribute(m.attribute_id);
    };
    const upSeen = new Set<Uuid>();
    const up = (id: Uuid) => {
      if (upSeen.has(id) || !l.attribute.has(id)) return;
      upSeen.add(id);
      addAttribute(id);
      for (const m of l.mappingsOfAttribute.get(id) ?? []) addMapping(m.id);
      for (const input of l.calculationInputs(id)) {
        calculation = true;
        up(input);
      }
      for (const f of l.feedsOf(id)) {
        feeds.add(f.id);
        for (const input of f.inputs) up(input);
      }
    };
    const downSeen = new Set<Uuid>();
    const down = (id: Uuid) => {
      if (downSeen.has(id) || !l.attribute.has(id)) return;
      downSeen.add(id);
      addAttribute(id);
      for (const u of users.get(id) ?? NONE) {
        calculation = true;
        down(u);
      }
      for (const f of feedsReading.get(id) ?? []) {
        feeds.add(f.feed.id);
        down(f.target);
      }
    };
    const connected = (id: Uuid) =>
      (l.mappingsOfAttribute.get(id)?.length ?? 0) > 0 ||
      l.calculationInputs(id).length > 0 ||
      l.feedsOf(id).length > 0 ||
      (users.get(id)?.length ?? 0) > 0 ||
      (feedsReading.get(id)?.length ?? 0) > 0;
    /** An entity: every attribute on a path, up and down (unconnected ones are no layer item). */
    const entity = (id: Uuid) => {
      entities.add(id);
      for (const a of l.attributesOf.get(id) ?? []) {
        if (!connected(a.id)) continue;
        up(a.id);
        down(a.id);
      }
    };
    const column = (id: Uuid) => {
      addColumn(id);
      for (const m of l.mappingsOfColumn.get(id) ?? []) {
        mappings.add(m.id);
        down(m.attribute_id);
      }
    };
    /** A table: itself, and every column a mapping reads with what it feeds (unmapped columns are no layer item). */
    const table = (id: Uuid) => {
      tables.add(id);
      for (const c of l.columnsOf.get(id) ?? []) if ((l.mappingsOfColumn.get(c.id)?.length ?? 0) > 0) column(c.id);
    };
    return {
      sets: { tables, columns, attributes, entities, mappings, feeds },
      calculation: () => calculation,
      addAttribute,
      addColumn,
      addMapping,
      up,
      down,
      entity,
      column,
      table,
    };
  };

  const lineageOf = (t: LineageTarget): Lineage | null => {
    if (!exists(t)) return null;
    const w = walker();
    const self = new Set<string>();
    switch (t.kind) {
      case "entity":
        w.entity(t.id);
        self.add(key("entity", t.id));
        break;
      case "concept":
        for (const e of conceptEntities.get(t.id) ?? NONE) w.entity(e);
        break;
      case "attribute":
        w.up(t.id);
        w.down(t.id);
        self.add(key("attribute", t.id));
        break;
      case "source_column":
        w.column(t.id);
        self.add(key("source_column", t.id));
        break;
      case "source_table":
        w.table(t.id);
        self.add(key("source_table", t.id));
        break;
      case "source_system":
        for (const table of tablesOfSystem(t.id)) {
          w.table(table);
          self.add(key("source_table", table));
        }
        break;
      case "mapping": {
        const m = l.mapping.get(t.id)!;
        w.addMapping(m.id);
        w.down(m.attribute_id);
        for (const c of l.inputsOf.get(m.id) ?? []) self.add(key("source_column", c.id));
        self.add(key("attribute", m.attribute_id));
        break;
      }
      case "feed": {
        const f = feedById.get(t.id)!;
        w.sets.feeds.add(t.id);
        for (const input of f.feed.inputs) {
          w.up(input);
          self.add(key("attribute", input));
        }
        w.down(f.target);
        self.add(key("attribute", f.target));
        break;
      }
      case "relationship": {
        const r = relationships.find((x) => x.id === t.id)!;
        w.entity(r.from_entity_id);
        w.entity(r.to_entity_id);
        self.add(key("entity", r.from_entity_id));
        self.add(key("entity", r.to_entity_id));
        break;
      }
      case "requirement": {
        // what it is traced to: its scope with the mappings around it, as Focus on the requirement lights it
        const s = index.scope(t.id);
        for (const e of s.entities) w.sets.entities.add(e);
        for (const id of s.tables) w.sets.tables.add(id);
        for (const id of s.columns) w.addColumn(id);
        for (const id of s.mappings) w.addMapping(id);
        for (const a of s.attributes) {
          w.addAttribute(a);
          for (const m of l.mappingsOfAttribute.get(a) ?? []) w.addMapping(m.id);
        }
        for (const c of s.columns) for (const m of l.mappingsOfColumn.get(c) ?? []) w.addMapping(m.id);
        for (const f of s.feeds ?? NONE) w.sets.feeds.add(f);
        self.add(key("requirement", t.id));
        break;
      }
    }
    const requirements = t.kind === "requirement" ? [t.id] : requirementsOf(t);
    const { tables, columns, attributes, entities, mappings, feeds } = w.sets;
    const logical: Uuid[] = [];
    const dimensional: Uuid[] = [];
    for (const a of ordered(attributes, l.attributeOrder)) (l.isDimensional(a) ? dimensional : logical).push(a);
    const touched = mappings.size > 0 || feeds.size > 0 || w.calculation() || (t.kind === "requirement" ? attributes.size + entities.size + columns.size + tables.size > 0 : requirements.length > 0);
    return {
      tables: ordered(tables, tableOrder),
      columns: ordered(columns, columnOrder),
      attributes: logical,
      entities: ordered(entities, entityOrder),
      dimensional,
      requirements,
      mappings: ordered(mappings, mappingOrder),
      feeds: ordered(feeds, feedOrder),
      self,
      touched,
    };
  };

  const impactOf = (t: LineageTarget): Impact | null => {
    if (t.kind === "requirement" || t.kind === "relationship" || !exists(t)) return null;
    const fed = new Set<Uuid>();
    const calculated = new Set<Uuid>();
    const dimensional = new Set<Uuid>();
    const entities = new Set<Uuid>();
    const rels = new Set<Uuid>();
    const seen = new Set<Uuid>();
    const affectedEntity = (attributeId: Uuid) => {
      const e = entityOf(attributeId);
      if (e) entities.add(e);
    };
    const reached = (id: Uuid) => {
      (l.isDimensional(id) ? dimensional : calculated).add(id);
      affectedEntity(id);
    };
    const downstream = (id: Uuid) => {
      if (seen.has(id)) return;
      seen.add(id);
      for (const u of users.get(id) ?? NONE) {
        if (!l.isDimensional(u)) calculated.add(u);
        else dimensional.add(u);
        affectedEntity(u);
        downstream(u);
      }
      for (const f of feedsReading.get(id) ?? []) {
        reached(f.target);
        downstream(f.target);
      }
    };
    const start = (attributeId: Uuid) => {
      if (!l.attribute.has(attributeId)) return;
      if (l.isDimensional(attributeId)) dimensional.add(attributeId);
      else fed.add(attributeId);
      affectedEntity(attributeId);
      downstream(attributeId);
    };
    const fromColumn = (id: Uuid) => {
      for (const m of l.mappingsOfColumn.get(id) ?? []) start(m.attribute_id);
    };
    let own: Uuid | undefined;
    const roots: Uuid[] = [];
    switch (t.kind) {
      case "source_column":
        fromColumn(t.id);
        break;
      case "source_table":
        for (const c of l.columnsOf.get(t.id) ?? []) fromColumn(c.id);
        break;
      case "source_system":
        for (const table of tablesOfSystem(t.id)) for (const c of l.columnsOf.get(table) ?? []) fromColumn(c.id);
        break;
      case "mapping":
        start(l.mapping.get(t.id)!.attribute_id);
        break;
      case "feed": {
        const f = feedById.get(t.id)!;
        start(f.target);
        break;
      }
      case "attribute":
        own = entityOf(t.id);
        downstream(t.id);
        roots.push(t.id);
        break;
      case "entity":
        own = t.id;
        for (const a of l.attributesOf.get(t.id) ?? []) downstream(a.id);
        for (const r of relationships) if (r.from_entity_id === t.id || r.to_entity_id === t.id) rels.add(r.id);
        break;
      case "concept":
        for (const e of conceptEntities.get(t.id) ?? NONE) {
          entities.add(e);
          for (const a of l.attributesOf.get(e) ?? []) downstream(a.id);
        }
        break;
    }
    // § 2.4: the item's own requirements, the affected attributes', and those with an affected entity as an item
    const reqs = new Set<Uuid>(requirementsOf(t));
    for (const a of [...roots, ...fed, ...calculated, ...dimensional]) reqsOf("attribute", a).forEach((r) => reqs.add(r));
    for (const e of [...entities, ...(own ? [own] : [])]) entityItemOf.get(e)?.forEach((r) => reqs.add(r));
    if (own) entities.delete(own);
    return {
      attributes: ordered(fed, l.attributeOrder),
      calculated: ordered(calculated, l.attributeOrder),
      dimensional: ordered(dimensional, l.attributeOrder),
      entities: ordered(entities, entityOrder),
      relationships: ordered(rels, relationshipOrder),
      requirements: ordered(reqs, requirementOrder),
    };
  };

  // the systems upstream of each attribute, once each (its sources are upstream only, so no whole lineage is walked)
  const tableOrderOf = (a: Uuid, b: Uuid) => (tableOrder.get(a) ?? 0) - (tableOrder.get(b) ?? 0);
  const upTables = new Map<Uuid, ReadonlySet<Uuid>>();
  const tablesUp = (id: Uuid, path: Set<Uuid> = new Set()): ReadonlySet<Uuid> => {
    const known = upTables.get(id);
    if (known) return known;
    if (path.has(id)) return new Set();
    path.add(id);
    const out = new Set<Uuid>();
    for (const m of l.mappingsOfAttribute.get(id) ?? []) for (const c of l.inputsOf.get(m.id) ?? []) out.add(c.source_table_id);
    for (const input of l.calculationInputs(id)) tablesUp(input, path).forEach((x) => out.add(x));
    for (const f of l.feedsOf(id)) for (const input of f.inputs) if (l.attribute.has(input)) tablesUp(input, path).forEach((x) => out.add(x));
    path.delete(id);
    upTables.set(id, out);
    return out;
  };
  const systemsOfTables = (tables: Iterable<Uuid>): readonly Uuid[] => {
    const out: Uuid[] = [];
    for (const table of [...new Set(tables)].sort(tableOrderOf)) {
      const s = systemOf.get(table);
      if (s && !out.includes(s)) out.push(s);
    }
    return out;
  };
  /** The source systems an item reads: a table's or a column's own; through the sources upstream otherwise (the lineage's tables). */
  const systemsOf = (t: LineageTarget): readonly Uuid[] => {
    if (!exists(t)) return NONE;
    switch (t.kind) {
      case "source_system":
        return [t.id];
      case "source_table":
        return systemsOfTables([t.id]);
      case "source_column":
        return systemsOfTables([l.column.get(t.id)!.source_table_id]);
      case "attribute":
        return systemsOfTables(tablesUp(t.id));
      case "entity": {
        const tables: Uuid[] = [];
        for (const a of l.attributesOf.get(t.id) ?? []) tables.push(...tablesUp(a.id));
        return systemsOfTables(tables);
      }
      case "mapping":
        return systemsOfTables((l.inputsOf.get(t.id) ?? []).map((c) => c.source_table_id));
      case "feed":
        return systemsOfTables(feedById.get(t.id)!.feed.inputs.flatMap((a) => [...tablesUp(a)]));
      default:
        return NONE;
    }
  };

  // slice 64 (D-T2): the paths one direction at a time, with distances between cards (a 0-1 breadth-first walk: a step to
  // an attribute of the same entity costs nothing, to another entity or a table one)
  const stepsOf = (start: StepStart, direction: StepDirection, { oneStep = false }: { oneStep?: boolean } = {}): LineageSteps | null => {
    if (start.kind === "entity" ? !l.entities.has(start.id) : !l.tables.has(start.id)) return null;
    const attributeAt = new Map<Uuid, number>();
    const entityAt = new Map<Uuid, number>();
    const tableAt = new Map<Uuid, number>();
    const queue: [Uuid, number][] = [];
    const reach = <K>(at: Map<K, number>, k: K, d: number): boolean => {
      const was = at.get(k);
      if (was !== undefined && was <= d) return false;
      at.set(k, d);
      return true;
    };
    /** An attribute reached at distance d (`front`: at the same distance as the one it was reached from). */
    const visit = (id: Uuid, d: number, front: boolean) => {
      if (!l.attribute.has(id) || !reach(attributeAt, id, d)) return;
      const e = entityOf(id);
      if (e) reach(entityAt, e, d);
      if (front) queue.unshift([id, d]);
      else queue.push([id, d]);
    };
    const stepTo = (from: Uuid, to: Uuid, d: number) => {
      const same = entityOf(from) !== undefined && entityOf(from) === entityOf(to);
      visit(to, same ? d : d + 1, same);
    };
    if (start.kind === "entity") {
      for (const a of l.attributesOf.get(start.id) ?? []) visit(a.id, 0, false);
    } else if (direction === "down") {
      for (const c of l.columnsOf.get(start.id) ?? []) for (const m of l.mappingsOfColumn.get(c.id) ?? []) visit(m.attribute_id, 1, false);
    }
    while (queue.length) {
      const [id, d] = queue.shift()!;
      if (attributeAt.get(id)! < d) continue;
      // one step: a card at distance 1 is recorded, never walked past
      if (oneStep && d >= 1) continue;
      if (direction === "up") {
        for (const m of l.mappingsOfAttribute.get(id) ?? []) for (const c of l.inputsOf.get(m.id) ?? []) reach(tableAt, c.source_table_id, d + 1);
        for (const input of l.calculationInputs(id)) stepTo(id, input, d);
        for (const f of l.feedsOf(id)) for (const input of f.inputs) stepTo(id, input, d);
      } else {
        for (const u of users.get(id) ?? NONE) stepTo(id, u, d);
        for (const f of feedsReading.get(id) ?? []) stepTo(id, f.target, d);
      }
    }
    if (start.kind === "entity") entityAt.delete(start.id);
    const listed = (at: Map<Uuid, number>, order: ReadonlyMap<Uuid, number>): LineageStep[] =>
      [...at]
        .filter(([, d]) => d >= 1)
        .sort(([a, da], [b, db]) => da - db || (order.get(a) ?? Number.MAX_SAFE_INTEGER) - (order.get(b) ?? Number.MAX_SAFE_INTEGER))
        .map(([id, distance]) => ({ id, distance }));
    return { entities: listed(entityAt, entityOrder), tables: listed(tableAt, tableOrder) };
  };

  // slice 65: `stepsOf`'s walk, from a row too, with every row and link it passes; its cards are `stepsOf`'s (tested)
  const pathsOf = (start: PathStart, direction: StepDirection, { depth = Number.POSITIVE_INFINITY }: { depth?: number } = {}): LineagePaths | null => {
    if (!exists(start)) return null;
    const at = { attributes: new Map<Uuid, number>(), columns: new Map<Uuid, number>(), entities: new Map<Uuid, number>(), tables: new Map<Uuid, number>(), mappings: new Map<Uuid, number>(), feeds: new Map<Uuid, number>() };
    // a level of attributes at a time: a calculation inside an entity stays on its level, a feed leads to the next one
    let level: Uuid[] = [];
    let next: Uuid[] = [];
    const reach = (map: Map<Uuid, number>, id: Uuid, d: number) => {
      if (d <= depth && !map.has(id)) map.set(id, d);
    };
    const follow = (columnId: Uuid) => {
      for (const m of l.mappingsOfColumn.get(columnId) ?? []) {
        reach(at.mappings, m.id, 1);
        next.push(m.attribute_id);
      }
    };
    if (start.kind === "attribute") level.push(start.id);
    else if (start.kind === "entity") level.push(...(l.attributesOf.get(start.id) ?? []).map((a) => a.id));
    else if (direction === "down") {
      if (start.kind === "source_column") follow(start.id);
      else for (const c of l.columnsOf.get(start.id) ?? []) follow(c.id);
    }
    for (let d = 0; (level.length || next.length) && d <= depth; d++) {
      for (let i = 0; i < level.length; i++) {
        const id = level[i]!;
        if (!l.attribute.has(id) || at.attributes.has(id)) continue;
        at.attributes.set(id, d);
        const own = entityOf(id);
        if (own) reach(at.entities, own, d);
        const to = (other: Uuid) => (entityOf(other) === own ? level : next).push(other);
        if (direction === "up") {
          for (const m of l.mappingsOfAttribute.get(id) ?? []) {
            reach(at.mappings, m.id, d + 1);
            for (const c of l.inputsOf.get(m.id) ?? []) {
              reach(at.columns, c.id, d + 1);
              reach(at.tables, c.source_table_id, d + 1);
            }
          }
          for (const input of l.calculationInputs(id)) to(input);
          for (const f of l.feedsOf(id)) {
            reach(at.feeds, f.id, d + 1);
            f.inputs.forEach(to);
          }
        } else {
          for (const u of users.get(id) ?? NONE) to(u);
          for (const f of feedsReading.get(id) ?? []) {
            reach(at.feeds, f.feed.id, d + 1);
            to(f.target);
          }
        }
      }
      level = next;
      next = [];
    }
    const own = start.kind === "entity" ? start.id : start.kind === "attribute" ? entityOf(start.id) : undefined;
    if (own) at.entities.delete(own);
    if (start.kind === "attribute") at.attributes.delete(start.id);
    if (start.kind === "entity") for (const a of l.attributesOf.get(start.id) ?? []) at.attributes.delete(a.id);
    const listed = (map: ReadonlyMap<Uuid, number>, order: ReadonlyMap<Uuid, number>): LineageStep[] =>
      ordered(map.keys(), order)
        .map((id) => ({ id, distance: map.get(id)! }))
        .sort((a, b) => a.distance - b.distance);
    return {
      entities: listed(at.entities, entityOrder),
      tables: listed(at.tables, tableOrder),
      attributes: listed(at.attributes, l.attributeOrder),
      columns: listed(at.columns, columnOrder),
      mappings: listed(at.mappings, mappingOrder),
      feeds: listed(at.feeds, feedOrder),
    };
  };

  const feedsReadingOf = (attributeId: Uuid): readonly LineageFeed[] =>
    ordered(new Set((feedsReading.get(attributeId) ?? []).map((f) => f.feed.id)), feedOrder).map((feedId) => ({ feedId, target: feedById.get(feedId)!.target }));
  const entityItemRequirements = (entityId: Uuid): readonly Uuid[] => ordered(entityItemOf.get(entityId) ?? [], requirementOrder);

  return { lineageOf, impactOf, requirementsOf, systemsOf, feedsReading: feedsReadingOf, entityItemRequirements, stepsOf, pathsOf };
}
