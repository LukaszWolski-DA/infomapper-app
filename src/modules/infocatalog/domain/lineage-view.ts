// The drawer's Lineage and Impact (slice 40, S40-01, S40-02; acceptance C1 to C5, § 2.4, § 2.5; the prototype's
// `lineageHtml` and `impactHtml`): plain data built on the server from InfoMapper's lineage function
// (`src/domain/model/lineage.ts`) over the item's workspace, its nodes named as the prototype names them and each one
// pointing to the catalog item it opens (`ref`), or to nothing. Pure.

import type { CatalogCanvas } from "@/domain/catalog/canvases";
import type { CatalogAnchors, CatalogDocument, LineageNode } from "@/domain/catalog/contribution";
import type { CatalogRef } from "@/domain/catalog/details";
import type { CatalogItem } from "@/domain/catalog/items";
import type { Uuid } from "@/domain/ids";
import type { LineageIndex, LineageTarget } from "@/domain/model/lineage";
import type { WorkspaceSnapshot } from "@/domain/model/workspace-model";
import type { ModuleTable } from "@/domain/types";

/** The first chips of a Lineage layer, then "+{n} more" (S40-01). */
export const LINEAGE_LIMIT = 12;
/** The first chips of an Impact layer, then "+{n} more" (S40-02). */
export const IMPACT_LIMIT = 10;

export const LINEAGE_NOTE = "source → model → requirement";
export const IMPACT_NOTE = "what depends on this";
export const NO_LINEAGE = "Nothing feeds or uses it yet.";
export const NO_IMPACT = "Nothing depends on it yet.";

/** "If it changes, {n} objects in {m} layers may be affected." (one object, one layer). */
export const impactSummary = (objects: number, layers: number): string =>
  `If it changes, ${objects.toLocaleString("en")} ${objects === 1 ? "object" : "objects"} in ${layers.toLocaleString("en")} ${layers === 1 ? "layer" : "layers"} may be affected.`;

export type ChipLook = "physical" | "logical" | "req" | "context";

export interface LineageChip {
  /** `{kind}:{id}`, unique in its layer. */
  readonly key: string;
  readonly label: string;
  readonly look: ChipLook;
  /** The item it opens in the drawer; none: not clickable. */
  readonly ref: CatalogRef | null;
  /** The item itself (S40-01's highlight). */
  readonly current?: true;
  /** A data quality rule ("DQ rule"). */
  readonly dq?: true;
  /** A canvas (Impact): a link for a reader with a role. */
  readonly canvas?: CatalogCanvas;
  /** A document (Impact): a link. */
  readonly document?: CatalogDocument;
}

export interface LineageLayer {
  readonly key: string;
  readonly title: string;
  readonly count: number;
  /** The first `LINEAGE_LIMIT` or `IMPACT_LIMIT`. */
  readonly chips: readonly LineageChip[];
  readonly more: number;
}

export interface LineageView {
  /** Empty: "Nothing feeds or uses it yet." (§ 2.5). */
  readonly layers: readonly LineageLayer[];
}

export interface ImpactView {
  /** Empty: "Nothing depends on it yet." */
  readonly layers: readonly LineageLayer[];
  /** Every object in every layer (the summary's n). */
  readonly total: number;
}

/** What the composition hands over: the workspace's lineage, and where canvases and documents come from. */
export interface LineageViewInput {
  readonly snapshot: WorkspaceSnapshot<ModuleTable>;
  readonly item: CatalogItem;
  readonly lineage: {
    readonly index: LineageIndex;
    readonly target: (item: CatalogItem) => LineageTarget | null;
    readonly ref: (node: LineageNode) => CatalogRef | null;
  };
  /** The canvases that show any of these cards, the best first. */
  readonly canvasesShowing: (anchors: CatalogAnchors) => readonly CatalogCanvas[];
  /** The documents that include any of these entities or tables, as the reader sees them (none without a role). */
  readonly documentsIncluding: (anchors: CatalogAnchors) => readonly CatalogDocument[];
  /** Slice 41 (S41-03): every item per layer (an item's Markdown), instead of the drawer's first 12 and 10. */
  readonly unlimited?: boolean;
}

const layer = (key: string, title: string, chips: readonly LineageChip[], limit: number): LineageLayer | null =>
  chips.length ? { key, title, count: chips.length, chips: chips.slice(0, limit), more: Math.max(0, chips.length - limit) } : null;
const present = (xs: readonly (LineageLayer | null)[]): LineageLayer[] => xs.filter((x): x is LineageLayer => x !== null);

/** Lineage and Impact for the drawer; null each where the item has none (C5: Impact also not for a requirement or a relationship). */
export function lineageViews(input: LineageViewInput): { lineage: LineageView | null; impact: ImpactView | null } {
  const { snapshot, item } = input;
  const lineageLimit = input.unlimited ? Number.MAX_SAFE_INTEGER : LINEAGE_LIMIT;
  const impactLimit = input.unlimited ? Number.MAX_SAFE_INTEGER : IMPACT_LIMIT;
  const target = input.lineage.target(item);
  if (!target) return { lineage: null, impact: null };
  const index = input.lineage.index;
  const lineage = index.lineageOf(target);
  if (!lineage) return { lineage: null, impact: null };

  const m = snapshot.model;
  const entities = new Map(m.entities.map((e) => [e.id, e]));
  const attributes = new Map(m.attributes.map((a) => [a.id, a]));
  const tables = new Map(m.sourceTables.map((t) => [t.id, t]));
  const columns = new Map(m.sourceColumns.map((c) => [c.id, c]));
  const systems = new Map(m.sourceSystems.map((s) => [s.id, s.name]));
  const requirements = new Map(snapshot.requirements.map((r) => [r.id, r]));
  const relationships = new Map(m.relationships.map((r) => [r.id, r]));
  const self = lineage.self;
  const mark = (key: string): { current?: true } => (self.has(key) ? { current: true } : {});

  const tableChip = (id: Uuid): LineageChip => {
    const t = tables.get(id);
    return { key: `source_table:${id}`, label: t ? `${systems.get(t.source_system_id) ?? "?"} · ${t.name}` : "?", look: "physical", ref: { kind: "source_table", id }, ...mark(`source_table:${id}`) };
  };
  const columnChip = (id: Uuid): LineageChip => {
    const c = columns.get(id);
    return { key: `source_column:${id}`, label: c ? `${tables.get(c.source_table_id)?.name ?? "?"}.${c.name}` : "?", look: "physical", ref: { kind: "source_column", id }, ...mark(`source_column:${id}`) };
  };
  // a dimension attribute's chip reads "{Dim}.{attribute}" and opens its measure, key, fact or dimension (C3)
  const attributeChip = (id: Uuid, current = true): LineageChip => {
    const a = attributes.get(id);
    return {
      key: `attribute:${id}`,
      label: a ? `${entities.get(a.entity_id)?.name ?? "?"}.${a.name}` : "?",
      look: "logical",
      ref: input.lineage.ref({ kind: "attribute", id }),
      ...(current ? mark(`attribute:${id}`) : {}),
    };
  };
  const entityChip = (id: Uuid, current = true): LineageChip => ({
    key: `entity:${id}`,
    label: entities.get(id)?.name ?? "?",
    look: "logical",
    ref: input.lineage.ref({ kind: "entity", id }),
    ...(current ? mark(`entity:${id}`) : {}),
  });
  const requirementChip = (id: Uuid, current = true): LineageChip => {
    const r = requirements.get(id);
    return {
      key: `requirement:${id}`,
      label: r ? `${r.key} ${r.name}` : "?",
      look: "req",
      ref: { kind: "requirement", id },
      ...(r?.kind === "dq_rule" ? { dq: true as const } : {}),
      ...(current ? mark(`requirement:${id}`) : {}),
    };
  };
  const relationshipChip = (id: Uuid): LineageChip => {
    const r = relationships.get(id);
    const logical = !!r && entities.get(r.from_entity_id)?.model_level === "logical";
    return {
      key: `relationship:${id}`,
      label: r ? `${entities.get(r.from_entity_id)?.name ?? "?"} ${r.label || "relates to"} ${entities.get(r.to_entity_id)?.name ?? "?"}` : "?",
      look: "logical",
      // the catalog's relationships are the logical level's (slice 39, C2)
      ref: logical ? { kind: "relationship", id } : null,
    };
  };

  const lineageView: LineageView = lineage.touched
    ? {
        layers: present([
          layer("tables", "Source tables", lineage.tables.map(tableChip), lineageLimit),
          layer("columns", "Source columns", lineage.columns.map(columnChip), lineageLimit),
          layer("attributes", "Attributes", lineage.attributes.map((id) => attributeChip(id)), lineageLimit),
          layer("entities", "Entities", lineage.entities.map((id) => entityChip(id)), lineageLimit),
          // only while InfoCube is on in the workspace (with it off nothing dimensional is live: C-7)
          snapshot.workspace.infocube ? layer("dimensional", "Dimensional attributes", lineage.dimensional.map((id) => attributeChip(id)), lineageLimit) : null,
          layer("requirements", "Requirements and rules", lineage.requirements.map((id) => requirementChip(id)), lineageLimit),
        ]),
      }
    : { layers: [] };

  const impact = index.impactOf(target);
  if (!impact) return { lineage: lineageView, impact: null };
  // the canvases and documents of the item and of what it affects: its own entity or table, and the affected entities
  const own = item.anchors;
  const anchors: CatalogAnchors = {
    entities: [...new Set([...own.entities, ...impact.entities])],
    tables: [...new Set(own.tables)],
  };
  const canvases: LineageChip[] = [];
  for (const c of input.canvasesShowing(anchors)) {
    if (canvases.some((x) => x.key === `canvas:${c.canvasId}`)) continue;
    canvases.push({ key: `canvas:${c.canvasId}`, label: c.canvasName, look: "context", ref: null, canvas: c });
  }
  const documents: LineageChip[] = input.documentsIncluding(anchors).map((d) => ({ key: `document:${d.id}`, label: d.name, look: "context", ref: null, document: d }));
  const layers = present([
    layer("fed", "Attributes fed", impact.attributes.map((id) => attributeChip(id, false)), impactLimit),
    layer("calculated", "Calculated attributes", impact.calculated.map((id) => attributeChip(id, false)), impactLimit),
    snapshot.workspace.infocube ? layer("dimensional", "Dimensional attributes", impact.dimensional.map((id) => attributeChip(id, false)), impactLimit) : null,
    layer("entities", "Entities", impact.entities.map((id) => entityChip(id, false)), impactLimit),
    layer("relationships", "Relationships", impact.relationships.map(relationshipChip), impactLimit),
    layer("requirements", "Requirements and rules", impact.requirements.map((id) => requirementChip(id, false)), impactLimit),
    layer("canvases", "Canvases", canvases, impactLimit),
    layer("documents", "Documents", documents, impactLimit),
  ]);
  return { lineage: lineageView, impact: { layers, total: layers.reduce((n, l) => n + l.count, 0) } };
}
