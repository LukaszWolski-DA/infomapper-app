// What the chat «Ask the agent» is told of a canvas (slice 70, Q5): the selected elements, and the cards on it, as kinds, ids
// and names as the agent's tools have them. A frame stands for its cards; a note, a label and a bundle are no elements of the
// model. And the way back (step 4): what a link of an answer selects, and what «Show on canvas» lights. Pure.

import type { CanvasUiApi } from "@/canvas/context";
import type { Selection } from "@/canvas/line-data";
import type { ShowTarget } from "@/canvas/context";
import { MODULE_OBJECT_KINDS, moduleEntityKind, moduleObject, moduleObjects } from "@/compose/agent-subject";
import type { SubjectElement } from "@/domain/chat/subject";
import type { Lit } from "@/domain/model/lit";
import { compareText } from "@/domain/export/order";
import type { Uuid } from "@/domain/ids";
import type { ModuleView } from "@/ui/modules";
import type { PanelContext } from "./inspector";

type Indexes = Pick<PanelContext, "ix" | "rx">;
export type AgentCard = { readonly id: Uuid; readonly kind: "ent" | "src"; readonly targetId: Uuid };


/** What a card shows, as an element of the model; nothing for one the model does not hold. */
function cardElements({ ix, rx }: Indexes, modules: ModuleView) {
  const entity = (id: Uuid): SubjectElement[] => {
    const e = ix.entity.get(id);
    return e ? [{ kind: moduleEntityKind(modules, id) ?? "entity", id, name: e.name }] : [];
  };
  const table = (id: Uuid): SubjectElement[] => {
    const t = ix.table.get(id);
    return t ? [{ kind: "source_table", id, name: t.name }] : [];
  };
  const requirement = (id: Uuid): SubjectElement[] => {
    const r = rx.byId.get(id);
    return r ? [{ kind: "requirement", id, name: `${r.key} ${r.name}` }] : [];
  };
  return { entity, table, requirement };
}

/** Entities and a module's first, then source tables, then requirements. */
const cardRank = (kind: string) => (kind === "requirement" ? 2 : kind === "source_table" ? 1 : 0);

/**
 * The cards of the open canvas, those in a collapsed frame too, never their rows: by kind, name and id, so that the same
 * canvas always gives the same block, wherever its cards stand. `placed`: whether a requirement has a card on it.
 */
export function canvasElements(indexes: Indexes, cards: readonly AgentCard[], placed: (requirementId: Uuid) => boolean, modules: ModuleView): SubjectElement[] {
  const { entity, table, requirement } = cardElements(indexes, modules);
  return [
    ...cards.flatMap((c) => (c.kind === "ent" ? entity(c.targetId) : table(c.targetId))),
    ...[...indexes.rx.byId.keys()].filter(placed).flatMap(requirement),
  ].sort((a, b) => cardRank(a.kind) - cardRank(b.kind) || compareText(a.name, b.name) || compareText(a.id, b.id));
}

export function selectedElements(sel: Selection, { ix, rx }: Indexes, cards: readonly AgentCard[], modules: ModuleView, frameView: CanvasUiApi["frameView"]): SubjectElement[] {
  if (!sel) return [];
  const { entity, table, requirement } = cardElements({ ix, rx }, modules);
  const attributeName = (id: Uuid) => {
    const a = ix.attribute.get(id);
    return a ? `${ix.entity.get(a.entity_id)?.name ?? "?"}.${a.name}` : null;
  };
  const columnName = (id: Uuid) => {
    const c = ix.column.get(id);
    return c ? `${ix.table.get(c.source_table_id)?.name ?? "?"}.${c.name}` : null;
  };
  const named = (kind: string, id: Uuid, name: string | null | undefined): SubjectElement[] => (name ? [{ kind, id, name }] : []);
  const frame = (id: Uuid) => (frameView(id)?.members ?? []).flatMap((m) => (m.kind === "ent" ? entity(m.targetId) : table(m.targetId)));
  switch (sel.t) {
    case "card": {
      const card = cards.find((c) => c.id === sel.id);
      return card ? (card.kind === "ent" ? entity(card.targetId) : table(card.targetId)) : [];
    }
    case "row": {
      const attribute = attributeName(sel.id);
      return attribute ? named("attribute", sel.id, attribute) : named("source_column", sel.id, columnName(sel.id));
    }
    case "multi":
      return sel.keys.flatMap((key) => {
        const id = key.slice(key.indexOf(":") + 1);
        if (key.startsWith("entity:")) return entity(id);
        if (key.startsWith("source:")) return table(id);
        return key.startsWith("frame:") ? frame(id) : key.startsWith("req:") ? requirement(id) : [];
      });
    case "frame":
      return frame(sel.id);
    case "map": {
      const m = ix.mapping.get(sel.id);
      if (!m) return [];
      const inputs = ix.model.mappingInputs.filter((i) => i.mapping_id === m.id && i.deleted_at === null).flatMap((i) => columnName(i.source_column_id) ?? []);
      return named("mapping", m.id, `${inputs.join(", ") || "?"} → ${attributeName(m.attribute_id) ?? "?"}`);
    }
    case "rel": {
      const r = ix.model.relationships.find((x) => x.id === sel.id);
      return named("relationship", sel.id, r && `${ix.entity.get(r.from_entity_id)?.name ?? "?"} → ${ix.entity.get(r.to_entity_id)?.name ?? "?"}`);
    }
    case "req":
      return requirement(sel.id);
    case "ext": {
      const object = moduleObject(modules, sel.kind, sel.id);
      return object ? named(object.kind, sel.id, `${object.inputs.map((i) => attributeName(i) ?? "?").join(", ") || "?"} → ${attributeName(object.target) ?? "?"}`) : [];
    }
    case "element":
      if (sel.kind === "entity") return entity(sel.id);
      if (sel.kind === "source_table") return table(sel.id);
      if (sel.kind === "attribute") return named("attribute", sel.id, attributeName(sel.id));
      if (sel.kind === "source_column") return named("source_column", sel.id, columnName(sel.id));
      return named("source_system", sel.id, ix.model.sourceSystems.find((s) => s.id === sel.id)?.name);
    default:
      return [];
  }
}

/** What a link selects: on the canvas (`show`), or in the details panel (`panel`). Null: the model no longer has it. */
export function linkTarget({ kind, id }: SubjectElement, { ix, rx }: Indexes, modules: ModuleView): { show?: ShowTarget; panel: Selection } | null {
  const { model } = ix;
  switch (kind) {
    case "source_table":
      return ix.table.has(id) ? { show: { t: "table", id }, panel: { t: "element", kind: "source_table", id } } : null;
    case "attribute":
      return ix.attribute.has(id) ? { show: { t: "attribute", id }, panel: { t: "element", kind: "attribute", id } } : null;
    case "source_column":
      return ix.column.has(id) ? { show: { t: "column", id }, panel: { t: "element", kind: "source_column", id } } : null;
    case "mapping":
      return ix.mapping.has(id) ? { show: { t: "map", id }, panel: { t: "map", id } } : null;
    case "relationship":
      return model.relationships.some((r) => r.id === id) ? { show: { t: "rel", id }, panel: { t: "rel", id } } : null;
    case "requirement":
      return rx.byId.has(id) ? { show: { t: "req", id }, panel: { t: "req", id } } : null;
    case "source_system":
      return model.sourceSystems.some((s) => s.id === id) ? { panel: { t: "element", kind: "source_system", id } } : null;
    case "source_relationship": {
      // it is selected through the table that holds the key, as its line on the canvas is (D-62)
      const table = model.sourceRelationships.find((r) => r.id === id)?.source_table_id;
      return table && ix.table.has(table) ? { show: { t: "table", id: table }, panel: { t: "element", kind: "source_table", id: table } } : null;
    }
  }
  const object = MODULE_OBJECT_KINDS[kind];
  if (object) return moduleObject(modules, object, id) ? { show: { t: "ext", kind: object, id }, panel: { t: "ext", kind: object, id } } : null;
  // an entity, under its own kind or a module's (a fact, a dimension)
  return ix.entity.has(id) ? { show: { t: "entity", id }, panel: { t: "element", kind: "entity", id } } : null;
}

/**
 * What «Show on canvas» lights: the elements named, the cards that hold them, and the lines between them; a line named
 * itself too. `here`: how many of the elements this canvas shows. A card named without any of its rows stands for all of
 * them, so its lines to the others light; one named with rows only for those.
 */
export function marksOf(elements: readonly SubjectElement[], { ix, rx }: Indexes, cards: readonly AgentCard[], placed: (requirementId: Uuid) => boolean, modules: ModuleView): { lit: Lit; here: number } {
  const { model } = ix;
  const onCanvas = new Set(cards.map((c) => c.targetId));
  const entities = new Set<Uuid>(), tables = new Set<Uuid>(), requirements = new Set<Uuid>();
  const rows: Lit["rows"] = new Map();
  const mappings = new Set<Uuid>(), relationships = new Set<Uuid>(), lines = new Set<Uuid>();
  /** Cards named themselves, and cards a row of which is. */
  const whole = new Set<Uuid>(), byRow = new Set<Uuid>();
  const objects = moduleObjects(modules);
  const entityOf = (attributeId: Uuid) => ix.attribute.get(attributeId)?.entity_id;
  const tableOf = (columnId: Uuid) => ix.column.get(columnId)?.source_table_id;
  const columnsOf = (mappingId: Uuid) => (ix.inputsOf.get(mappingId) ?? []).filter((i) => i.deleted_at === null).map((i) => i.source_column_id);
  const isHere = (id: Uuid | undefined) => !!id && onCanvas.has(id);

  const add = ({ kind, id }: SubjectElement): boolean => {
    switch (kind) {
      case "attribute":
      case "source_column": {
        const card = kind === "attribute" ? entityOf(id) : tableOf(id);
        if (!card) return false;
        (kind === "attribute" ? entities : tables).add(card);
        byRow.add(card);
        rows.set(id, "marked");
        return isHere(card);
      }
      case "source_table":
        whole.add(id);
        tables.add(id);
        return isHere(id);
      case "requirement":
        requirements.add(id);
        return rx.byId.has(id) && placed(id);
      case "relationship": {
        const r = model.relationships.find((x) => x.id === id);
        if (!r) return false;
        relationships.add(id);
        entities.add(r.from_entity_id).add(r.to_entity_id);
        return isHere(r.from_entity_id) && isHere(r.to_entity_id);
      }
      case "source_relationship": {
        const r = model.sourceRelationships.find((x) => x.id === id);
        if (!r) return false;
        tables.add(r.source_table_id).add(r.to_source_table_id);
        return isHere(r.source_table_id) && isHere(r.to_source_table_id);
      }
      case "mapping": {
        const target = entityOf(ix.mapping.get(id)?.attribute_id ?? "");
        if (!target) return false;
        const from = columnsOf(id).flatMap((c) => tableOf(c) ?? []);
        mappings.add(id);
        entities.add(target);
        for (const t of from) tables.add(t);
        return isHere(target) && from.some(isHere);
      }
      case "dimensional_mapping": {
        const object = objects.get(id);
        const target = object && entityOf(object.target);
        if (!target) return false;
        const from = object.inputs.flatMap((a) => entityOf(a) ?? []);
        lines.add(id);
        for (const e of [target, ...from]) entities.add(e);
        return isHere(target) && from.some(isHere);
      }
      default:
        whole.add(id);
        entities.add(id);
        return ix.entity.has(id) && isHere(id);
    }
  };
  const here = elements.filter(add).length;

  const stands = (rowId: Uuid, card: Uuid | undefined) => rows.has(rowId) || (!!card && whole.has(card) && !byRow.has(card));
  const attribute = (id: Uuid) => stands(id, entityOf(id));
  for (const m of model.mappings) if (attribute(m.attribute_id) && columnsOf(m.id).some((c) => stands(c, tableOf(c)))) mappings.add(m.id);
  for (const r of model.relationships) if (whole.has(r.from_entity_id) && whole.has(r.to_entity_id)) relationships.add(r.id);
  for (const [id, { target, inputs }] of objects) if (attribute(target) && inputs.some(attribute)) lines.add(id);
  return { lit: { entities, tables, rows, mappings, relationships, requirements, lines }, here };
}
